import { Router, Request, Response } from 'express';
import { elements, generateId, ServerElement } from '../../types.js';
import { broadcast, clients } from '../store.js';
import logger from '../../utils/logger.js';

export function createSyncRouter(): Router {
  const router = Router();

  // Sync elements from frontend (overwrite sync)
  router.post('/', (req: Request, res: Response) => {
    try {
      const { elements: frontendElements, timestamp } = req.body;

      logger.info(`Sync request received: ${frontendElements.length} elements`, {
        timestamp, elementCount: frontendElements.length
      });

      if (!Array.isArray(frontendElements)) {
        return res.status(400).json({ success: false, error: 'Expected elements to be an array' });
      }

      const beforeCount = elements.size;

      elements.clear();
      logger.info(`Cleared existing elements: ${beforeCount} elements removed`);

      let successCount = 0;
      const processedElements: ServerElement[] = [];

      frontendElements.forEach((element: any, index: number) => {
        try {
          const elementId = element.id || generateId();
          const processedElement: ServerElement = {
            ...element,
            id: elementId,
            syncedAt: new Date().toISOString(),
            source: 'frontend_sync',
            syncTimestamp: timestamp,
            version: 1
          };
          elements.set(elementId, processedElement);
          processedElements.push(processedElement);
          successCount++;
        } catch (elementError) {
          logger.warn(`Failed to process element ${index}:`, elementError);
        }
      });

      logger.info(`Sync completed: ${successCount}/${frontendElements.length} elements synced`);

      broadcast({
        type: 'elements_synced',
        count: successCount,
        timestamp: new Date().toISOString(),
        source: 'manual_sync'
      });

      res.json({
        success: true,
        message: `Successfully synced ${successCount} elements`,
        count: successCount,
        syncedAt: new Date().toISOString(),
        beforeCount,
        afterCount: elements.size
      });
    } catch (error) {
      logger.error('Sync error:', error);
      res.status(500).json({
        success: false,
        error: (error as Error).message,
        details: 'Internal server error during sync operation'
      });
    }
  });

  // Sync status endpoint
  router.get('/status', (req: Request, res: Response) => {
    res.json({
      success: true,
      elementCount: elements.size,
      timestamp: new Date().toISOString(),
      memoryUsage: {
        heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
      },
      websocketClients: clients.size
    });
  });

  return router;
}
