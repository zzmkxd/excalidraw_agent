import { Router, Request, Response } from 'express';
import {
  elements,
  generateId,
  normalizeFontFamily,
  EXCALIDRAW_ELEMENT_TYPES,
  ServerElement,
  ElementCreatedMessage,
  ElementUpdatedMessage,
  ElementDeletedMessage,
  BatchCreatedMessage,
} from '../../types.js';
import { broadcast } from '../store.js';
import { CreateElementSchema, UpdateElementSchema } from '../../schemas/index.js';
import { convertTextToLabel } from '../../utils/element-conversion.js';
import { normalizeLineBreakMarkup } from '../../utils/text-normalize.js';
import { resolveArrowBindings } from '../../arrow-utils.js';
import logger from '../../utils/logger.js';

export function createElementsRouter(): Router {
  const router = Router();

  // Get all elements
  router.get('/', (req: Request, res: Response) => {
    try {
      const elementsArray = Array.from(elements.values());
      res.json({ success: true, elements: elementsArray, count: elementsArray.length });
    } catch (error) {
      logger.error('Error fetching elements:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  // Create new element
  router.post('/', (req: Request, res: Response) => {
    try {
      const params = CreateElementSchema.parse(req.body);
      logger.info('Creating element via API', { type: params.type });

      const id = params.id || generateId();
      const element: ServerElement = {
        id,
        ...convertTextToLabel(params) as any,
        fontFamily: normalizeFontFamily(params.fontFamily),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1
      };

      if (element.type === 'arrow' || element.type === 'line') {
        resolveArrowBindings([element]);
      }

      elements.set(id, element);

      broadcast({ type: 'element_created', element } as ElementCreatedMessage);

      res.json({ success: true, element });
    } catch (error) {
      logger.error('Error creating element:', error);
      res.status(400).json({ success: false, error: (error as Error).message });
    }
  });

  // Clear all elements (must be before /:id route)
  router.delete('/clear', (req: Request, res: Response) => {
    try {
      const count = elements.size;
      elements.clear();
      broadcast({ type: 'canvas_cleared', timestamp: new Date().toISOString() });
      logger.info(`Canvas cleared: ${count} elements removed`);
      res.json({ success: true, message: `Cleared ${count} elements`, count });
    } catch (error) {
      logger.error('Error clearing canvas:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  // Batch create elements
  router.post('/batch', (req: Request, res: Response) => {
    try {
      const { elements: elementsToCreate } = req.body;

      if (!Array.isArray(elementsToCreate)) {
        return res.status(400).json({ success: false, error: 'Expected an array of elements' });
      }

      const createdElements: ServerElement[] = [];

      elementsToCreate.forEach(elementData => {
        const params = CreateElementSchema.parse(elementData);
        const id = params.id || generateId();
        const element: ServerElement = {
          id,
          ...convertTextToLabel(params) as any,
          fontFamily: normalizeFontFamily(params.fontFamily),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          version: 1
        };
        createdElements.push(element);
      });

      resolveArrowBindings(createdElements);

      createdElements.forEach(el => elements.set(el.id, el));

      broadcast({ type: 'elements_batch_created', elements: createdElements } as BatchCreatedMessage);

      res.json({ success: true, elements: createdElements, count: createdElements.length });
    } catch (error) {
      logger.error('Error batch creating elements:', error);
      res.status(400).json({ success: false, error: (error as Error).message });
    }
  });

  // Get element by ID
  router.get('/:id', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ success: false, error: 'Element ID is required' });

      const element = elements.get(id);
      if (!element) return res.status(404).json({ success: false, error: `Element with ID ${id} not found` });

      res.json({ success: true, element });
    } catch (error) {
      logger.error('Error fetching element:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  // Update element
  router.put('/:id', (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const updates = UpdateElementSchema.parse({ id, ...req.body });

      if (!id) return res.status(400).json({ success: false, error: 'Element ID is required' });

      const existingElement = elements.get(id);
      if (!existingElement) {
        return res.status(404).json({ success: false, error: `Element with ID ${id} not found` });
      }

      const updatedElement: ServerElement = {
        ...existingElement,
        ...updates,
        fontFamily: updates.fontFamily !== undefined ? normalizeFontFamily(updates.fontFamily) : existingElement.fontFamily,
        updatedAt: new Date().toISOString(),
        version: (existingElement.version || 0) + 1
      };

      // Keep Excalidraw text source in sync
      const hasTextUpdate = Object.prototype.hasOwnProperty.call(req.body, 'text');
      const hasOriginalTextUpdate = Object.prototype.hasOwnProperty.call(req.body, 'originalText');
      if (updatedElement.type === EXCALIDRAW_ELEMENT_TYPES.TEXT && hasTextUpdate && !hasOriginalTextUpdate) {
        const incomingText = updates.text ?? '';
        const existingText = typeof existingElement.text === 'string' ? existingElement.text : '';
        const existingOriginalText = typeof existingElement.originalText === 'string' ? existingElement.originalText : '';
        const existingOriginalHasBr = /<\s*b\s*r\s*\/?\s*>/i.test(existingOriginalText);
        const normalizedExistingText = normalizeLineBreakMarkup(existingText);
        const normalizedExistingOriginalText = normalizeLineBreakMarkup(existingOriginalText);

        if (existingOriginalHasBr && incomingText === normalizedExistingText && normalizedExistingOriginalText) {
          updatedElement.text = normalizedExistingOriginalText;
          updatedElement.originalText = normalizedExistingOriginalText;
        } else {
          updatedElement.originalText = incomingText;
        }
      }

      elements.set(id, updatedElement);

      broadcast({ type: 'element_updated', element: updatedElement } as ElementUpdatedMessage);

      res.json({ success: true, element: updatedElement });
    } catch (error) {
      logger.error('Error updating element:', error);
      res.status(400).json({ success: false, error: (error as Error).message });
    }
  });

  // Delete element
  router.delete('/:id', (req: Request, res: Response) => {
    try {
      const { id } = req.params;

      if (!id) return res.status(400).json({ success: false, error: 'Element ID is required' });
      if (!elements.has(id)) return res.status(404).json({ success: false, error: `Element with ID ${id} not found` });

      elements.delete(id);

      broadcast({ type: 'element_deleted', elementId: id } as ElementDeletedMessage);

      res.json({ success: true, message: `Element ${id} deleted successfully` });
    } catch (error) {
      logger.error('Error deleting element:', error);
      res.status(500).json({ success: false, error: (error as Error).message });
    }
  });

  return router;
}
