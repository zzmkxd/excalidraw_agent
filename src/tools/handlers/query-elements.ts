import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { QuerySchema } from '../../schemas/mcp.schema.js';
import fetch from 'node-fetch';

async function handle(ctx: HandlerContext, args: any) {
  const { type, filter, bbox } = QuerySchema.parse(args || {});
  const queryParams = new URLSearchParams();
  if (type) queryParams.set('type', type);
  if (filter) Object.entries(filter).forEach(([k, v]) => queryParams.set(k, String(v)));
  if (bbox) {
    if (bbox.x_min !== undefined) queryParams.set('x_min', String(bbox.x_min));
    if (bbox.x_max !== undefined) queryParams.set('x_max', String(bbox.x_max));
    if (bbox.y_min !== undefined) queryParams.set('y_min', String(bbox.y_min));
    if (bbox.y_max !== undefined) queryParams.set('y_max', String(bbox.y_max));
  }
  const url = `${ctx.expressServerUrl}/api/elements/search?${queryParams}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP server error: ${response.status}`);
  const data = await response.json() as any;
  return { content: [{ type: 'text', text: JSON.stringify(data.elements || [], null, 2) }] };
}

registerHandler('query_elements', handle);
