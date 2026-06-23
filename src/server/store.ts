import WebSocket from 'ws';
import type { WebSocketMessage, SimpleExcalidrawElement } from '../types.js';

// WebSocket connections
export const clients = new Set<WebSocket>();

// Phase 2: cached selection data from browser → Claude via MCP
export const selectionState: {
  elements: SimpleExcalidrawElement[] | null;
  timestamp: string | null;
  filePath: string | null;
} = {
  elements: null,
  timestamp: null,
  filePath: null,
};

// Broadcast to all connected clients
export function broadcast(message: WebSocketMessage): void {
  const data = JSON.stringify(message);
  clients.forEach(client => {
    try {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    } catch {
      clients.delete(client);
    }
  });
}
