import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { z } from 'zod';
import fs from 'fs';
import fetch from 'node-fetch';
import { sanitizeFilePath } from '../../utils/file-path.js';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, args: any) {
  const params = z.object({ filePath: z.string().optional() }).parse(args || {});
  logger.info('Exporting scene via MCP');

  const response = await fetch(`${ctx.expressServerUrl}/api/elements`);
  if (!response.ok) throw new Error(`Failed to fetch elements: ${response.status}`);
  const data = await response.json() as any;
  const sceneElements = data.elements || [];

  let sceneFiles: Record<string, any> = {};
  try {
    const filesResponse = await fetch(`${ctx.expressServerUrl}/api/files`);
    if (filesResponse.ok) {
      const filesData = await filesResponse.json() as any;
      sceneFiles = filesData.files || {};
    }
  } catch { /* best effort */ }

  const excalidrawScene: any = {
    type: 'excalidraw', version: 2, source: 'mcp-excalidraw-server',
    elements: sceneElements,
    appState: { viewBackgroundColor: '#ffffff', gridSize: null },
    ...(Object.keys(sceneFiles).length > 0 ? { files: sceneFiles } : {})
  };

  const jsonString = JSON.stringify(excalidrawScene, null, 2);

  if (params.filePath) {
    const safePath = sanitizeFilePath(params.filePath);
    fs.writeFileSync(safePath, jsonString, 'utf-8');
    return { content: [{ type: 'text', text: `Scene exported to ${safePath} (${sceneElements.length} elements)` }] };
  }

  return { content: [{ type: 'text', text: jsonString }] };
}

registerHandler('export_scene', handle);
