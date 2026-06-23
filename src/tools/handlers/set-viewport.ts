import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { z } from 'zod';
import fetch from 'node-fetch';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, args: any) {
  const params = z.object({
    scrollToContent: z.boolean().optional(),
    scrollToElementId: z.string().optional(),
    zoom: z.number().min(0.1).max(10).optional(),
    offsetX: z.number().optional(),
    offsetY: z.number().optional()
  }).parse(args || {});

  logger.info('Setting viewport via MCP', params);

  const response = await fetch(`${ctx.expressServerUrl}/api/viewport`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });

  if (!response.ok) {
    const errData = await response.json() as any;
    throw new Error(errData.error || `Viewport request failed: ${response.status}`);
  }

  const result = await response.json() as any;
  return { content: [{ type: 'text', text: `Viewport updated successfully.\n\n${JSON.stringify(result, null, 2)}` }] };
}

registerHandler('set_viewport', handle);
