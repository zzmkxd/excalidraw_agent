import { Router, Request, Response } from 'express';
import { elements, snapshots, Snapshot } from '../../types.js';
import logger from '../../utils/logger.js';

export function createSnapshotsRouter(): Router {
  const router = Router();

  router.post('/', (req: Request, res: Response) => {
    try {
      const { name } = req.body;

      if (!name || typeof name !== 'string') {
        return res.status(400).json({ success: false, error: 'Snapshot name is required' });
      }

      const snapshot: Snapshot = {
        name,
        elements: Array.from(elements.values()),
        createdAt: new Date().toISOString()
      };

      snapshots.set(name, snapshot);
      logger.info(`Snapshot saved: "${name}" with ${snapshot.elements.length} elements`);

      res.json({ success: true, name, elementCount: snapshot.elements.length, createdAt: snapshot.createdAt });
    } catch (error) {
      logger.error('Error saving snapshot:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  router.get('/', (req: Request, res: Response) => {
    try {
      const list = Array.from(snapshots.values()).map(s => ({
        name: s.name,
        elementCount: s.elements.length,
        createdAt: s.createdAt
      }));
      res.json({ success: true, snapshots: list, count: list.length });
    } catch (error) {
      logger.error('Error listing snapshots:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  router.get('/:name', (req: Request, res: Response) => {
    try {
      const { name } = req.params;
      const snapshot = snapshots.get(name!);

      if (!snapshot) {
        return res.status(404).json({ success: false, error: `Snapshot "${name}" not found` });
      }

      res.json({ success: true, snapshot });
    } catch (error) {
      logger.error('Error fetching snapshot:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  return router;
}
