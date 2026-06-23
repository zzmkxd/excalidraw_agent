import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { z } from 'zod';
import fs from 'fs';
import fetch from 'node-fetch';
import { sanitizeFilePath } from '../../utils/file-path.js';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, args: any) {
  const params = z.object({
    format: z.enum(['png', 'svg']),
    filePath: z.string().optional(),
    background: z.boolean().optional()
  }).parse(args);

  logger.info('Exporting to image via MCP', { format: params.format });

  const response = await fetch(`${ctx.expressServerUrl}/api/export/image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format: params.format, background: params.background ?? true })
  });

  if (!response.ok) {
    const errorData = await response.json() as any;
    throw new Error(errorData.error || `Export failed: ${response.status}`);
  }

  const result = await response.json() as { success: boolean; format: string; data: string };

  if (params.filePath) {
    const safePath = sanitizeFilePath(params.filePath);
    if (params.format === 'svg') {
      fs.writeFileSync(safePath, result.data, 'utf-8');
    } else {
      fs.writeFileSync(safePath, Buffer.from(result.data, 'base64'));
    }
    return { content: [{ type: 'text', text: `Image exported to ${safePath} (format: ${params.format})` }] };
  }

  return { content: [{ type: 'text', text: params.format === 'svg' ? result.data : `Base64 ${params.format} data (${result.data.length} chars). Use filePath to save to disk.` }] };
}

registerHandler('export_to_image', handle);
