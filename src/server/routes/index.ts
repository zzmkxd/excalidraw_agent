import type { Express } from 'express';
import { createElementsRouter } from './elements.js';
import { createSearchRouter } from './search.js';
import { createSyncRouter } from './sync.js';
import { createFilesRouter } from './files.js';
import { createExportRouter } from './export.js';
import { createViewportRouter } from './viewport.js';
import { createMermaidRouter } from './mermaid.js';
import { createSnapshotsRouter } from './snapshots.js';
import { createSelectionRouter } from './selection.js';
import { createMetaRouter, createFrontendRouter } from './meta.js';

export function mountAllRoutes(app: Express): void {
  // Health check (specific route, mounted early)
  app.use('/', createMetaRouter());

  // API sub-routes — mount specific prefixes BEFORE general /api/elements
  app.use('/api/elements/search', createSearchRouter());
  app.use('/api/elements/from-mermaid', createMermaidRouter());
  app.use('/api/elements/sync', createSyncRouter());

  // General elements CRUD (must come after more-specific prefixes above)
  app.use('/api/elements', createElementsRouter());

  // Selection
  app.use('/api/selection', createSelectionRouter());

  // Files
  app.use('/api/files', createFilesRouter());

  // Export
  app.use('/api/export', createExportRouter());

  // Viewport
  app.use('/api/viewport', createViewportRouter());

  // Snapshots
  app.use('/api/snapshots', createSnapshotsRouter());

  // Sync status (GET /api/sync/status)
  app.use('/api/sync', createSyncRouter());

  // Frontend (mount last — catches GET /)
  app.use('/', createFrontendRouter());
}
