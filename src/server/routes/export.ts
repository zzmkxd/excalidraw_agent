import { Router, Request, Response } from 'express';
import { elements, files, generateId, ExcalidrawFile, InitialElementsMessage } from '../../types.js';
import { broadcast, clients } from '../store.js';
import logger from '../../utils/logger.js';

interface PendingExport {
  resolve: (data: { format: string; data: string }) => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
  collectionTimeout: ReturnType<typeof setTimeout> | null;
  bestResult: { format: string; data: string } | null;
}

export function createExportRouter(): Router {
  const router = Router();
  const pendingExports = new Map<string, PendingExport>();

  router.post('/image', (req: Request, res: Response) => {
    try {
      const { format, background } = req.body;

      if (!format || !['png', 'svg'].includes(format)) {
        return res.status(400).json({ success: false, error: 'format must be "png" or "svg"' });
      }

      if (clients.size === 0) {
        return res.status(503).json({
          success: false,
          error: 'No frontend client connected. Open the canvas in a browser first.'
        });
      }

      const requestId = generateId();

      const exportPromise = new Promise<{ format: string; data: string }>((resolve, reject) => {
        const timeout = setTimeout(() => {
          const pending = pendingExports.get(requestId);
          pendingExports.delete(requestId);
          if (pending?.bestResult) {
            resolve(pending.bestResult);
          } else {
            reject(new Error('Export timed out after 30 seconds'));
          }
        }, 30000);

        pendingExports.set(requestId, { resolve, reject, timeout, collectionTimeout: null, bestResult: null });
      });

      // Sync all clients to canonical state before exporting
      const filesObj: Record<string, ExcalidrawFile> = {};
      files.forEach((f, id) => { filesObj[id] = f; });
      broadcast({
        type: 'initial_elements',
        elements: Array.from(elements.values()),
        ...(files.size > 0 ? { files: filesObj } : {})
      } as InitialElementsMessage & { files?: Record<string, ExcalidrawFile> });

      setTimeout(() => {
        broadcast({ type: 'export_image_request', requestId, format, background: background ?? true });
      }, 800);

      exportPromise
        .then(result => {
          res.json({ success: true, format: result.format, data: result.data });
        })
        .catch(error => {
          res.status(500).json({ success: false, error: (error as Error).message });
        });
    } catch (error) {
      logger.error('Error initiating image export:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  router.post('/image/result', (req: Request, res: Response) => {
    try {
      const { requestId, format, data, error } = req.body;

      if (!requestId) return res.status(400).json({ success: false, error: 'requestId is required' });

      const pending = pendingExports.get(requestId);
      if (!pending) return res.json({ success: true });

      if (error) {
        logger.warn(`Export error from one client (requestId=${requestId}): ${error}`);
        return res.json({ success: true });
      }

      if (!pending.bestResult || data.length > pending.bestResult.data.length) {
        pending.bestResult = { format, data };
      }

      if (!pending.collectionTimeout) {
        pending.collectionTimeout = setTimeout(() => {
          const p = pendingExports.get(requestId);
          if (p?.bestResult) {
            clearTimeout(p.timeout);
            pendingExports.delete(requestId);
            p.resolve(p.bestResult);
          }
        }, 3000);
      }

      res.json({ success: true });
    } catch (error) {
      logger.error('Error processing export result:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  return router;
}
