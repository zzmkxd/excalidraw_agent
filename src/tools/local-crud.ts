import { elements, generateId, ServerElement } from '../types.js';
import { broadcast } from '../server/store.js';

export function createElementLocal(elementData: ServerElement): ServerElement {
  const id = elementData.id || generateId();
  const element: ServerElement = { ...elementData, id };
  elements.set(id, element);
  broadcast({ type: 'element_created', element });
  return element;
}

export function updateElementLocal(elementData: Partial<ServerElement> & { id: string }): ServerElement | null {
  const { id, ...updates } = elementData;
  const existing = elements.get(id);
  if (!existing) return null;
  const updated: ServerElement = { ...existing, ...updates, id };
  elements.set(id, updated);
  broadcast({ type: 'element_updated', element: updated });
  return updated;
}

export function deleteElementLocal(id: string): boolean {
  const existed = elements.delete(id);
  if (existed) broadcast({ type: 'element_deleted', elementId: id });
  return existed;
}

export function batchCreateElementsLocal(elementsData: ServerElement[]): ServerElement[] {
  const created: ServerElement[] = [];
  for (const data of elementsData) {
    const id = data.id || generateId();
    const element: ServerElement = { ...data, id };
    elements.set(id, element);
    created.push(element);
  }
  broadcast({ type: 'elements_batch_created', elements: created });
  return created;
}

export function getElementLocal(id: string): ServerElement | null {
  return elements.get(id) || null;
}
