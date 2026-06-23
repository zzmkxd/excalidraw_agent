import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { ElementSchema } from '../../schemas/mcp.schema.js';
import { generateId, ServerElement, normalizeFontFamily } from '../../types.js';
import { convertTextToLabel, normalizePoints } from '../../utils/element-conversion.js';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, args: any) {
  const params = ElementSchema.parse(args);
  logger.info('Creating element via MCP', { type: params.type });

  const { startElementId, endElementId, id: customId, ...elementProps } = params;
  const id = customId || generateId();
  const element: ServerElement = {
    id, ...elementProps,
    points: elementProps.points ? normalizePoints(elementProps.points) : undefined,
    ...(startElementId ? { start: { id: startElementId } } : {}),
    ...(endElementId ? { end: { id: endElementId } } : {}),
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), version: 1
  };

  if (element.fontFamily !== undefined) {
    element.fontFamily = normalizeFontFamily(element.fontFamily);
  }

  if ((startElementId || endElementId) && !elementProps.points) {
    (element as any).points = [[0, 0], [100, 0]];
  }

  const excalidrawElement = convertTextToLabel(element) as ServerElement;
  const canvasElement = await ctx.createElementLocal(excalidrawElement);

  if (!canvasElement) throw new Error('Failed to create element');

  logger.info('Element created via MCP', { id: excalidrawElement.id, type: excalidrawElement.type });

  return { content: [{ type: 'text', text: `Element created successfully!\n\n${JSON.stringify(canvasElement, null, 2)}\n\n✅ Synced to canvas` }] };
}

registerHandler('create_element', handle);
