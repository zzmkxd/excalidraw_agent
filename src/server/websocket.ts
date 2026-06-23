import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import logger from '../utils/logger.js';
import { clients, selectionState, broadcast } from './store.js';
import {
  elements,
  files,
  ExcalidrawFile,
  InitialElementsMessage,
  SyncStatusMessage,
  WebSocketMessage,
  ElementSelectedMessage,
} from '../types.js';

export function attachWebSocket(httpServer: Server): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer });

  wss.on('connection', (ws: WebSocket) => {
    clients.add(ws);
    logger.info(`WebSocket client connected (${clients.size} total)`);

    // Send current elements to new client
    const filesObj: Record<string, ExcalidrawFile> = {};
    files.forEach((f, id) => { filesObj[id] = f; });
    const initialMessage: InitialElementsMessage & { files?: Record<string, ExcalidrawFile> } = {
      type: 'initial_elements',
      elements: Array.from(elements.values()),
      ...(files.size > 0 ? { files: filesObj } : {})
    };
    ws.send(JSON.stringify(initialMessage));

    broadcast({
      type: 'sync_status',
      elementCount: elements.size,
      timestamp: new Date().toISOString(),
    } as SyncStatusMessage);

    ws.on('close', () => {
      clients.delete(ws);
      logger.info(`WebSocket client disconnected (${clients.size} remaining)`);
    });

    ws.on('error', (err: Error) => {
      logger.warn('WebSocket client error:', err.message);
      clients.delete(ws);
    });

    // Phase 2: receive selection data from browser
    ws.on('message', (raw) => {
      try {
        const msg: WebSocketMessage = JSON.parse(raw.toString());
        if (msg.type === 'element_selected') {
          const { elements: selectedElements, timestamp } = msg as ElementSelectedMessage;
          selectionState.elements = selectedElements;
          selectionState.timestamp = timestamp;
          ws.send(JSON.stringify({
            type: 'selection_ack',
            elementCount: selectedElements.length,
          }));
        }
      } catch (err) {
        logger.warn('Failed to parse WS message:', (err as Error).message);
      }
    });
  });

  return wss;
}
