import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(): express.Express {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // Serve static files from the build directory
  const staticDir = path.join(__dirname, '../../dist');
  app.use(express.static(staticDir));
  // Also serve frontend assets
  app.use(express.static(path.join(__dirname, '../../dist/frontend')));
  // Serve Excalidraw fonts so the font subsetting worker can fetch them for export
  app.use('/assets/fonts', express.static(
    path.join(__dirname, '../../node_modules/@excalidraw/excalidraw/dist/prod/fonts')
  ));

  return app;
}
