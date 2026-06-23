import { registerHandler } from '../router.js';
import type { HandlerContext } from '../context.js';
import { z } from 'zod';
import fetch from 'node-fetch';
import logger from '../../utils/logger.js';

async function handle(ctx: HandlerContext, args: any) {
  const params = z.object({
    mermaidDiagram: z.string(),
    config: z.object({
      startOnLoad: z.boolean().optional(),
      flowchart: z.object({ curve: z.enum(['linear', 'basis']).optional() }).optional(),
      themeVariables: z.object({ fontSize: z.string().optional() }).optional(),
      maxEdges: z.number().optional(),
      maxTextSize: z.number().optional()
    }).optional()
  }).parse(args);

  logger.info('Creating from Mermaid', { diagramLength: params.mermaidDiagram.length });

  const response = await fetch(`${ctx.expressServerUrl}/api/elements/from-mermaid`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mermaidDiagram: params.mermaidDiagram, config: params.config })
  });

  if (!response.ok) throw new Error(`HTTP server error: ${response.status}`);
  const result = await response.json() as any;

  return { content: [{ type: 'text', text: `Mermaid diagram sent for conversion!\n\n${JSON.stringify(result, null, 2)}\n\n⚠️  Note: The actual conversion happens in the frontend canvas with DOM access. Open the canvas at ${ctx.expressServerUrl} to see the diagram rendered.` }] };
}

registerHandler('create_from_mermaid', handle);
