import { ServerElement } from '../types.js';

/** Normalize points to [x, y] tuple format that Excalidraw expects */
export function normalizePoints(points: Array<{ x: number; y: number } | [number, number]>): [number, number][] {
  return points.map(p => {
    if (Array.isArray(p)) return p as [number, number];
    return [p.x, p.y] as [number, number];
  });
}

/**
 * Convert text property to label format for Excalidraw shapes.
 * Standalone text elements keep text as a direct property.
 * Shape elements (rectangle, ellipse, diamond, arrow, line, etc.)
 * get their text moved to label: { text }.
 */
export function convertTextToLabel(element: Partial<ServerElement> & { type?: string }): Partial<ServerElement> {
  if (element.text) {
    if (element.type === 'text') {
      return element;
    }
    const { text, ...rest } = element;
    return { ...rest, label: { text } };
  }
  return element;
}
