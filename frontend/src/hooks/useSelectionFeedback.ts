import { useRef, useCallback } from 'react';
import type { ExcalidrawElement } from '@excalidraw/excalidraw/types/element/types';
import { enrichSelection } from '../utils/spatial';

export function useSelectionFeedback(websocketRef: React.MutableRefObject<WebSocket | null>) {
  const prevSelectedIdsRef = useRef<string>('');

  const sendSelectionToServer = useCallback(
    (selectedElements: ExcalidrawElement[], allElements: readonly ExcalidrawElement[]) => {
      const ws = websocketRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        console.warn('[sel] WS not open, skip send.', ws?.readyState);
        return;
      }
      try {
        const enriched = enrichSelection(selectedElements, allElements);
        ws.send(JSON.stringify({
          type: 'element_selected',
          elements: enriched,
          timestamp: new Date().toISOString(),
        }));
        console.log('[sel] Sent', enriched.length, 'element(s) to server:', enriched.map(e => e.id));
      } catch (err) {
        console.error('[sel] enrich/send failed:', err);
      }
    },
    [websocketRef]
  );

  const handleSelectionChange = useCallback(
    (elements: readonly ExcalidrawElement[], appState: any) => {
      const currentIds = Object.keys(appState.selectedElementIds || {}).sort().join(',');
      if (currentIds === prevSelectedIdsRef.current) return;

      prevSelectedIdsRef.current = currentIds;

      if (currentIds) {
        const selected = elements.filter(e => appState.selectedElementIds[e.id]);
        if (selected.length > 0) {
          sendSelectionToServer(selected as ExcalidrawElement[], elements);
        }
      } else {
        // Phase 3: explicit empty selection when user deselects all
        websocketRef.current?.send(JSON.stringify({
          type: 'element_selected',
          elements: [],
          timestamp: new Date().toISOString(),
        }));
      }
    },
    [sendSelectionToServer, websocketRef]
  );

  return { handleSelectionChange };
}
