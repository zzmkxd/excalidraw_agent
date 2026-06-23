import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { z } from 'zod';
import { ElementSchema } from '../../schemas/mcp.schema.js';
import { generateId, ServerElement, normalizeFontFamily } from '../../types.js';
import { convertTextToLabel, normalizePoints } from '../../utils/element-conversion.js';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, args: any) {
  const params = z.object({ elements: z.array(ElementSchema) }).parse(args);
  logger.info('Batch creating elements via MCP', { count: params.elements.length });

  const createdElements: ServerElement[] = [];

  for (const elementData of params.elements) {
    const { startElementId, endElementId, id: customId, ...elementProps } = elementData;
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

    createdElements.push(convertTextToLabel(element) as ServerElement);
  }

  const canvasElements = await ctx.batchCreateElementsLocal(createdElements);

  if (!canvasElements) throw new Error('Failed to batch create elements');

  logger.info('Batch elements created via MCP', { count: canvasElements.length });

  return { content: [{ type: 'text', text: `${canvasElements.length} elements created successfully!\n\n${JSON.stringify({ success: true, elements: canvasElements, count: canvasElements.length, syncedToCanvas: true }, null, 2)}\n\n✅ All elements synced to canvas` }] };
}

registerHandler('batch_create_elements', handle);
