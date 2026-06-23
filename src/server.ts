import dotenv from 'dotenv';
dotenv.config();

import { createServer } from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import logger from './utils/logger.js';
import { createApp } from './server/app.js';
import { mountAllRoutes } from './server/routes/index.js';
import { startServer } from './server/startup.js';

// Create Express app and mount all routes
const app = createApp();
mountAllRoutes(app);

// Re-export shared state for index.ts
export { clients, selectionState, broadcast } from './server/store.js';

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '127.0.0.1';

function getErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

function resolveEntrypointPath(filePath: string | undefined): string | null {
  if (!filePath) return null;
  try {
    return fs.realpathSync(filePath);
  } catch (error) {
    const code = getErrorCode(error);
    if (code !== 'ENOENT') {
      logger.warn(`fs.realpathSync failed for "${filePath}", falling back to path.resolve.`, {
        code,
        error: error instanceof Error ? error.message : String(error)
      });
    }
    return path.resolve(filePath);
  }
}

// Auto-start when run directly (not imported by index.ts)
if (resolveEntrypointPath(fileURLToPath(import.meta.url)) === resolveEntrypointPath(process.argv[1])) {
  const httpServer = createServer(app);
  startServer(httpServer, HOST, PORT).catch(error => {
    logger.error('Failed to start canvas server:', error);
    process.exit(1);
  });
}

export default app;
