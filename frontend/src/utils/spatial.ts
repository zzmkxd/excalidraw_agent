import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types';

export const FONT_FAMILY_MAP: Record<number, string> = {
  1: 'Virgil, Segoe UI Emoji',
  2: 'Helvetica, Segoe UI Emoji',
  3: 'Cascadia, Segoe UI Emoji',
  4: 'Assistant, Segoe UI Emoji',
  5: 'Excalifont, Segoe UI Emoji',
};

export function checkTextOverflow(el: ExcalidrawElement): { overflow: boolean; renderedWidth: number; containerWidth: number } | null {
  if (!el.text || !el.width) return null;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const fontSize = (el as any).fontSize || 16;
  const fontFamily = typeof (el as any).fontFamily === 'number'
    ? FONT_FAMILY_MAP[(el as any).fontFamily] || FONT_FAMILY_MAP[1]
    : ((el as any).fontFamily as string) || FONT_FAMILY_MAP[1];
  ctx.font = `${fontSize}px ${fontFamily}`;
  const renderedWidth = ctx.measureText(el.text).width;
  const containerWidth = el.width - 20; // subtract padding
  return { overflow: renderedWidth > containerWidth, renderedWidth, containerWidth };
}

export function findOverlaps(target: ExcalidrawElement, all: readonly ExcalidrawElement[]) {
  const results: { elementId: string; area: number; severity: 'minor' | 'moderate' | 'severe' }[] = [];
  for (const e of all) {
    if (e.id === target.id || e.type === 'text') continue;
    const overlapX = Math.max(0, Math.min(target.x + (target.width || 0), e.x + (e.width || 0)) - Math.max(target.x, e.x));
    const overlapY = Math.max(0, Math.min(target.y + (target.height || 0), e.y + (e.height || 0)) - Math.max(target.y, e.y));
    const area = overlapX * overlapY;
    if (area <= 0) continue;
    const severity = area > 5000 ? 'severe' : area > 1000 ? 'moderate' : 'minor';
    results.push({ elementId: e.id, area, severity: severity as 'minor' | 'moderate' | 'severe' });
  }
  return results;
}

export function findNearby(target: ExcalidrawElement, all: readonly ExcalidrawElement[], radius: number = 200) {
  const cx = target.x + (target.width || 0) / 2;
  const cy = target.y + (target.height || 0) / 2;
  const results: { elementId: string; type: string; distance: number; direction: string }[] = [];
  for (const e of all) {
    if (e.id === target.id) continue;
    const ecx = e.x + (e.width || 0) / 2;
    const ecy = e.y + (e.height || 0) / 2;
    const dist = Math.sqrt((cx - ecx) ** 2 + (cy - ecy) ** 2);
    if (dist > radius) continue;
    const angle = Math.atan2(ecy - cy, ecx - cx) * 180 / Math.PI;
    let direction: string;
    if (angle > -45 && angle <= 45) direction = 'right';
    else if (angle > 45 && angle <= 135) direction = 'bottom';
    else if (angle > -135 && angle <= -45) direction = 'top';
    else direction = 'left';
    results.push({ elementId: e.id, type: e.type, distance: Math.round(dist), direction });
  }
  results.sort((a, b) => a.distance - b.distance);
  return results.slice(0, 10);
}

export function enrichSelection(selectedElements: ExcalidrawElement[], allElements: readonly ExcalidrawElement[]) {
  return selectedElements.map(el => {
    const overflow = checkTextOverflow(el);
    return {
      id: el.id,
      type: el.type,
      x: el.x,
      y: el.y,
      width: (el as any).width || 0,
      height: (el as any).height || 0,
      text: (el as any).text,
      fontSize: (el as any).fontSize,
      fontFamily: (el as any).fontFamily,
      strokeColor: el.strokeColor || '#1e1e1e',
      backgroundColor: el.backgroundColor || 'transparent',
      strokeWidth: el.strokeWidth || 1,
      strokeStyle: (el as any).strokeStyle || 'solid',
      fillStyle: el.fillStyle || 'solid',
      roughness: el.roughness || 0,
      opacity: el.opacity || 100,
      groupIds: el.groupIds || [],
      boundElementIds: (el.boundElements || []).map((b: any) => b.id).filter(Boolean),
      locked: el.locked || false,
      renderedOverflow: overflow || undefined,
      overlaps: findOverlaps(el, allElements),
      nearbyElements: findNearby(el, allElements),
    };
  });
}
