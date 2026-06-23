import { Router, Request, Response } from 'express';
import { elements } from '../../types.js';
import logger from '../../utils/logger.js';

export function createSearchRouter(): Router {
  const router = Router();

  router.get('/', (req: Request, res: Response) => {
    try {
      const { type, x_min, x_max, y_min, y_max, ...filters } = req.query;
      let results = Array.from(elements.values());

      if (type && typeof type === 'string') {
        results = results.filter(element => element.type === type);
      }

      if (x_min !== undefined || x_max !== undefined || y_min !== undefined || y_max !== undefined) {
        const xMin = x_min !== undefined ? Number(x_min) : -Infinity;
        const xMax = x_max !== undefined ? Number(x_max) : Infinity;
        const yMin = y_min !== undefined ? Number(y_min) : -Infinity;
        const yMax = y_max !== undefined ? Number(y_max) : Infinity;

        results = results.filter(el =>
          el.x >= xMin && el.x <= xMax && el.y >= yMin && el.y <= yMax
        );
      }

      if (Object.keys(filters).length > 0) {
        results = results.filter(element => {
          return Object.entries(filters).every(([key, value]) => {
            return (element as any)[key] === value;
          });
        });
      }

      res.json({ success: true, elements: results, count: results.length });
    } catch (error) {
      logger.error('Error querying elements:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  return router;
}
