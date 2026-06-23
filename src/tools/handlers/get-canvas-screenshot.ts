import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { z } from 'zod';
import fetch from 'node-fetch';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, args: any) {
  const params = z.object({ background: z.boolean().optional() }).parse(args || {});
  logger.info('Taking canvas screenshot via MCP');

  const response = await fetch(`${ctx.expressServerUrl}/api/export/image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format: 'png', background: params.background ?? true })
  });

  if (!response.ok) {
    const errData = await response.json() as any;
    throw new Error(errData.error || `Screenshot failed: ${response.status}`);
  }

  const result = await response.json() as { success: boolean; format: string; data: string };

  return {
    content: [
      { type: 'image' as const, data: result.data, mimeType: 'image/png' },
      { type: 'text', text: 'Canvas screenshot captured. This is what the diagram currently looks like.' }
    ]
  };
}

registerHandler('get_canvas_screenshot', handle);
