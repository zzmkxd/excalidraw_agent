import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import fetch from 'node-fetch';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, _args: any) {
  logger.info('Clearing canvas via MCP');
  const response = await fetch(`${ctx.expressServerUrl}/api/elements/clear`, { method: 'DELETE' });
  if (!response.ok) throw new Error(`Failed to clear canvas: ${response.status} ${response.statusText}`);
  const data = await response.json() as any;
  return { content: [{ type: 'text', text: `Canvas cleared.\n\n${JSON.stringify(data, null, 2)}` }] };
}

registerHandler('clear_canvas', handle);
