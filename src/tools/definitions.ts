import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import { EXCALIDRAW_ELEMENT_TYPES } from '../types.js';

export const tools: Tool[] = [
  {
    name: 'create_element',
    description: 'Create a new Excalidraw element. For arrows, use startElementId/endElementId to bind to shapes (auto-routes to edges).',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Custom element ID (optional, auto-generated if omitted). Use with startElementId/endElementId in batch_create_elements.' },
        type: { type: 'string', enum: Object.values(EXCALIDRAW_ELEMENT_TYPES) },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
        backgroundColor: { type: 'string' },
        strokeColor: { type: 'string' },
        strokeWidth: { type: 'number' },
        strokeStyle: { type: 'string', description: 'Stroke style: solid, dashed, dotted' },
        roughness: { type: 'number' },
        opacity: { type: 'number' },
        text: { type: 'string' },
        fontSize: { type: 'number' },
        fontFamily: { type: ['string', 'number'], description: 'Font family: virgil/hand/handwritten (1), helvetica/sans/sans-serif (2), cascadia/mono/monospace (3), excalifont (5), nunito (6), lilita/lilita one (7), comic shanns/comic (8), or numeric ID' },
        startElementId: { type: 'string', description: 'For arrows: ID of the element to bind the arrow start to. Arrow auto-routes to element edge.' },
        endElementId: { type: 'string', description: 'For arrows: ID of the element to bind the arrow end to. Arrow auto-routes to element edge.' },
        endArrowhead: { type: 'string', description: 'Arrowhead style at end: arrow, bar, dot, triangle, or null' },
        startArrowhead: { type: 'string', description: 'Arrowhead style at start: arrow, bar, dot, triangle, or null' }
      },
      required: ['type', 'x', 'y']
    }
  },
  {
    name: 'update_element',
    description: 'Update an existing Excalidraw element',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        type: { type: 'string', enum: Object.values(EXCALIDRAW_ELEMENT_TYPES) },
        x: { type: 'number' }, y: { type: 'number' },
        width: { type: 'number' }, height: { type: 'number' },
        backgroundColor: { type: 'string' }, strokeColor: { type: 'string' },
        strokeWidth: { type: 'number' }, strokeStyle: { type: 'string' },
        roughness: { type: 'number' }, opacity: { type: 'number' },
        text: { type: 'string' }, fontSize: { type: 'number' },
        fontFamily: { type: ['string', 'number'] }
      },
      required: ['id']
    }
  },
  {
    name: 'delete_element',
    description: 'Delete an Excalidraw element',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
  },
  {
    name: 'query_elements',
    description: 'Query Excalidraw elements with optional filters',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: Object.values(EXCALIDRAW_ELEMENT_TYPES) },
        filter: { type: 'object', additionalProperties: true },
        bbox: { type: 'object', description: 'Bounding box filter', properties: { x_min: { type: 'number' }, x_max: { type: 'number' }, y_min: { type: 'number' }, y_max: { type: 'number' } } }
      }
    }
  },
  {
    name: 'get_resource',
    description: 'Get an Excalidraw resource',
    inputSchema: { type: 'object', properties: { resource: { type: 'string', enum: ['scene', 'library', 'theme', 'elements'] } }, required: ['resource'] }
  },
  {
    name: 'group_elements',
    description: 'Group multiple elements together',
    inputSchema: { type: 'object', properties: { elementIds: { type: 'array', items: { type: 'string' } } }, required: ['elementIds'] }
  },
  {
    name: 'ungroup_elements',
    description: 'Ungroup a group of elements',
    inputSchema: { type: 'object', properties: { groupId: { type: 'string' } }, required: ['groupId'] }
  },
  {
    name: 'align_elements',
    description: 'Align elements to a specific position',
    inputSchema: { type: 'object', properties: { elementIds: { type: 'array', items: { type: 'string' } }, alignment: { type: 'string', enum: ['left', 'center', 'right', 'top', 'middle', 'bottom'] } }, required: ['elementIds', 'alignment'] }
  },
  {
    name: 'distribute_elements',
    description: 'Distribute elements evenly',
    inputSchema: { type: 'object', properties: { elementIds: { type: 'array', items: { type: 'string' } }, direction: { type: 'string', enum: ['horizontal', 'vertical'] } }, required: ['elementIds', 'direction'] }
  },
  {
    name: 'lock_elements',
    description: 'Lock elements to prevent modification',
    inputSchema: { type: 'object', properties: { elementIds: { type: 'array', items: { type: 'string' } } }, required: ['elementIds'] }
  },
  {
    name: 'unlock_elements',
    description: 'Unlock elements to allow modification',
    inputSchema: { type: 'object', properties: { elementIds: { type: 'array', items: { type: 'string' } } }, required: ['elementIds'] }
  },
  {
    name: 'create_from_mermaid',
    description: 'Convert a Mermaid diagram to Excalidraw elements and render them on the canvas',
    inputSchema: {
      type: 'object',
      properties: {
        mermaidDiagram: { type: 'string', description: 'The Mermaid diagram definition (e.g., "graph TD; A-->B; B-->C;")' },
        config: { type: 'object', properties: { startOnLoad: { type: 'boolean' }, flowchart: { type: 'object', properties: { curve: { type: 'string', enum: ['linear', 'basis'] } } }, themeVariables: { type: 'object', properties: { fontSize: { type: 'string' } } }, maxEdges: { type: 'number' }, maxTextSize: { type: 'number' } } }
      },
      required: ['mermaidDiagram']
    }
  },
  {
    name: 'batch_create_elements',
    description: 'Create multiple Excalidraw elements at once.',
    inputSchema: {
      type: 'object',
      properties: {
        elements: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, type: { type: 'string', enum: Object.values(EXCALIDRAW_ELEMENT_TYPES) }, x: { type: 'number' }, y: { type: 'number' }, width: { type: 'number' }, height: { type: 'number' }, backgroundColor: { type: 'string' }, strokeColor: { type: 'string' }, strokeWidth: { type: 'number' }, strokeStyle: { type: 'string' }, roughness: { type: 'number' }, opacity: { type: 'number' }, text: { type: 'string' }, fontSize: { type: 'number' }, fontFamily: { type: ['string', 'number'] }, startElementId: { type: 'string' }, endElementId: { type: 'string' }, endArrowhead: { type: 'string' }, startArrowhead: { type: 'string' } }, required: ['type', 'x', 'y'] } }
      },
      required: ['elements']
    }
  },
  {
    name: 'get_element',
    description: 'Get a single Excalidraw element by ID',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
  },
  {
    name: 'clear_canvas',
    description: 'Clear all elements from the canvas',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'export_scene',
    description: 'Export the current canvas to .excalidraw JSON format.',
    inputSchema: { type: 'object', properties: { filePath: { type: 'string' } } }
  },
  {
    name: 'import_scene',
    description: 'Import elements from a .excalidraw JSON file or raw JSON data',
    inputSchema: { type: 'object', properties: { filePath: { type: 'string' }, data: { type: 'string' }, mode: { type: 'string', enum: ['replace', 'merge'] } }, required: ['mode'] }
  },
  {
    name: 'export_to_image',
    description: 'Export the current canvas to PNG or SVG image.',
    inputSchema: { type: 'object', properties: { format: { type: 'string', enum: ['png', 'svg'] }, filePath: { type: 'string' }, background: { type: 'boolean' } }, required: ['format'] }
  },
  {
    name: 'duplicate_elements',
    description: 'Duplicate elements with a configurable offset',
    inputSchema: { type: 'object', properties: { elementIds: { type: 'array', items: { type: 'string' } }, offsetX: { type: 'number' }, offsetY: { type: 'number' } }, required: ['elementIds'] }
  },
  {
    name: 'snapshot_scene',
    description: 'Save a named snapshot of the current canvas state',
    inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] }
  },
  {
    name: 'restore_snapshot',
    description: 'Restore the canvas from a previously saved named snapshot',
    inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] }
  },
  {
    name: 'describe_scene',
    description: 'Get an AI-readable description of the current canvas',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'get_canvas_screenshot',
    description: 'Take a screenshot of the current canvas and return it as an image.',
    inputSchema: { type: 'object', properties: { background: { type: 'boolean' } } }
  },
  {
    name: 'read_diagram_guide',
    description: 'Returns a comprehensive design guide for creating beautiful Excalidraw diagrams.',
    inputSchema: { type: 'object', properties: { template: { type: 'string' } } }
  },
  {
    name: 'export_to_excalidraw_url',
    description: 'Export the current canvas to a shareable excalidraw.com URL.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'set_viewport',
    description: 'Control the canvas viewport (camera).',
    inputSchema: { type: 'object', properties: { scrollToContent: { type: 'boolean' }, scrollToElementId: { type: 'string' }, zoom: { type: 'number' }, offsetX: { type: 'number' }, offsetY: { type: 'number' } } }
  },
  {
    name: 'get_selection',
    description: 'Get the currently selected elements with full rendered context.',
    inputSchema: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'get_element_context',
    description: 'Get detailed context for a specific element by ID.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' }, radius: { type: 'number' } }, required: ['id'] }
  },
  {
    name: 'export_to_obsidian',
    description: 'Export the current canvas to an Obsidian-compatible .excalidraw.md file.',
    inputSchema: { type: 'object', properties: { filePath: { type: 'string' }, tags: { type: 'array', items: { type: 'string' } } }, required: ['filePath'] }
  },
  {
    name: 'import_from_obsidian',
    description: 'Import a diagram from an Obsidian .excalidraw.md file onto the canvas.',
    inputSchema: { type: 'object', properties: { filePath: { type: 'string' }, mode: { type: 'string', enum: ['replace', 'merge'] } }, required: ['filePath', 'mode'] }
  }
];
