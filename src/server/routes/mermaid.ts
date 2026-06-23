import { Router, Request, Response } from 'express';
import { broadcast } from '../store.js';
import logger from '../../utils/logger.js';

export function createMermaidRouter(): Router {
  const router = Router();

  router.post('/from-mermaid', (req: Request, res: Response) => {
    try {
      const { mermaidDiagram, config } = req.body;

      if (!mermaidDiagram || typeof mermaidDiagram !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Mermaid diagram definition is required'
        });
      }

      logger.info('Received Mermaid conversion request', {
        diagramLength: mermaidDiagram.length,
        hasConfig: !!config
      });

      broadcast({
        type: 'mermaid_convert',
        mermaidDiagram,
        config: config || {},
        timestamp: new Date().toISOString()
      });

      res.json({
        success: true,
        mermaidDiagram,
        config: config || {},
        message: 'Mermaid diagram sent to frontend for conversion.'
      });
    } catch (error) {
      logger.error('Error processing Mermaid diagram:', error);
      res.status(400).json({ success: false, error: (error as Error).message });
    }
  });

  return router;
}
