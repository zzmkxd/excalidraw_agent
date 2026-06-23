import { Router, Request, Response } from 'express';
import { selectionState } from '../store.js';
import logger from '../../utils/logger.js';

export function createSelectionRouter(): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    res.json({
      hasSelection: selectionState.elements !== null && selectionState.elements.length > 0,
      elementCount: selectionState.elements?.length || 0,
      timestamp: selectionState.timestamp,
      filePath: selectionState.filePath,
      elements: selectionState.elements || [],
    });
  });

  router.post('/update', (req: Request, res: Response) => {
    try {
      const { elements: selectedElements, timestamp, source, filePath } = req.body;
      if (!Array.isArray(selectedElements)) {
        return res.status(400).json({ error: 'elements must be an array' });
      }
      selectionState.elements = selectedElements;
      selectionState.timestamp = timestamp || new Date().toISOString();
      if (typeof filePath === 'string') {
        selectionState.filePath = filePath;
      }
      logger.info(`Selection updated via ${source || 'HTTP'}: ${selectedElements.length} element(s), file: ${filePath || 'N/A'}`);
      res.json({ success: true, elementCount: selectedElements.length, filePath: filePath || null });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  return router;
}
