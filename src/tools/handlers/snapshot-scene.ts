import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { z } from 'zod';
import fetch from 'node-fetch';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, args: any) {
  const params = z.object({ name: z.string() }).parse(args);
  logger.info('Saving snapshot via MCP', { name: params.name });

  const response = await fetch(`${ctx.expressServerUrl}/api/snapshots`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: params.name })
  });

  if (!response.ok) throw new Error(`Failed to save snapshot: ${response.status}`);
  const result = await response.json() as any;

  return { content: [{ type: 'text', text: `Snapshot "${params.name}" saved (${result.elementCount} elements)\n\n${JSON.stringify(result, null, 2)}` }] };
}

registerHandler('snapshot_scene', handle);
