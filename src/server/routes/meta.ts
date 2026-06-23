import { Router, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { elements } from '../../types.js';
import { clients } from '../store.js';
import logger from '../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createMetaRouter(): Router {
  const router = Router();

  router.get('/health', (req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      elements_count: elements.size,
      websocket_clients: clients.size
    });
  });

  return router;
}

export function createFrontendRouter(): Router {
  const router = Router();

  router.get('/', (req: Request, res: Response) => {
    const htmlFile = path.join(__dirname, '../../../dist/frontend/index.html');
    res.sendFile(htmlFile, (err) => {
      if (err) {
        logger.error('Error serving frontend:', err);
        res.status(404).send('Frontend not found. Please run "npm run build" first.');
      }
    });
  });

  return router;
}
