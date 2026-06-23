import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { z } from 'zod';
import fetch from 'node-fetch';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, args: any) {
  const params = z.object({ name: z.string() }).parse(args);
  logger.info('Restoring snapshot via MCP', { name: params.name });

  const response = await fetch(`${ctx.expressServerUrl}/api/snapshots/${encodeURIComponent(params.name)}`);
  if (!response.ok) throw new Error(`Snapshot "${params.name}" not found`);

  const data = await response.json() as any;

  await fetch(`${ctx.expressServerUrl}/api/elements/clear`, { method: 'DELETE' });
  const canvasElements = await ctx.batchCreateElementsLocal(data.snapshot.elements);

  return { content: [{ type: 'text', text: `Snapshot "${params.name}" restored (${data.snapshot.elements.length} elements)\n\n✅ Canvas updated` }] };
}

registerHandler('restore_snapshot', handle);
