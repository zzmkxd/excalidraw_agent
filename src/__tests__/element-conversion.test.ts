import { describe, it, expect } from 'vitest';
import { normalizePoints, convertTextToLabel } from '../utils/element-conversion.js';

describe('normalizePoints', () => {
  it('should pass through [x, y] tuples unchanged', () => {
    const input: [number, number][] = [[0, 0], [100, 50]];
    expect(normalizePoints(input)).toEqual([[0, 0], [100, 50]]);
  });

  it('should convert {x, y} objects to [x, y] tuples', () => {
    const input = [{ x: 10, y: 20 }, { x: 30, y: 40 }];
    expect(normalizePoints(input)).toEqual([[10, 20], [30, 40]]);
  });

  it('should handle mixed array and object points', () => {
    const input: Array<{ x: number; y: number } | [number, number]> = [
      [0, 0],
      { x: 50, y: 100 },
      [200, 300],
    ];
    expect(normalizePoints(input)).toEqual([[0, 0], [50, 100], [200, 300]]);
  });

  it('should return empty array for empty input', () => {
    expect(normalizePoints([])).toEqual([]);
  });
});

describe('convertTextToLabel', () => {
  it('should keep text property on type=text elements', () => {
    const el = { type: 'text', text: 'Hello', id: '1', x: 0, y: 0 };
    const result = convertTextToLabel(el);
    expect(result.text).toBe('Hello');
    expect(result.label).toBeUndefined();
  });

  it('should move text to label for rectangle elements', () => {
    const el = { type: 'rectangle', text: 'Box Label', id: '2', x: 10, y: 20 };
    const result = convertTextToLabel(el);
    expect(result.text).toBeUndefined();
    expect(result.label).toEqual({ text: 'Box Label' });
  });

  it('should move text to label for arrow elements', () => {
    const el = { type: 'arrow', text: 'Arrow Label', id: '3', x: 0, y: 0 };
    const result = convertTextToLabel(el);
    expect(result.text).toBeUndefined();
    expect(result.label).toEqual({ text: 'Arrow Label' });
  });

  it('should not add label if there is no text', () => {
    const el = { type: 'rectangle', id: '4', x: 0, y: 0 };
    const result = convertTextToLabel(el);
    expect(result.label).toBeUndefined();
    expect(result.text).toBeUndefined();
  });

  it('should preserve other properties when moving text to label', () => {
    const el = { type: 'ellipse', text: 'Ellipse', id: '5', x: 100, y: 200, strokeColor: '#ff0000' };
    const result = convertTextToLabel(el);
    expect(result.id).toBe('5');
    expect(result.x).toBe(100);
    expect(result.y).toBe(200);
    expect(result.strokeColor).toBe('#ff0000');
    expect(result.label).toEqual({ text: 'Ellipse' });
  });
});
