import net from 'net';
import type { Server } from 'http';
import logger from '../utils/logger.js';

const LOOPBACK_ADDRESSES = ['127.0.0.1', '::1'];

function formatHostForUrl(host: string): string {
  return host.includes(':') ? `[${host}]` : host;
}

function canConnect(host: string, port: number): Promise<boolean> {
  return new Promise(resolve => {
    let settled = false;
    const socket = net.createConnection({ host, port });

    const finish = (isOpen: boolean): void => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(isOpen);
    };

    socket.setTimeout(250);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

async function findExistingLoopbackListener(port: number): Promise<string | null> {
  for (const host of LOOPBACK_ADDRESSES) {
    if (await canConnect(host, port)) {
      return host;
    }
  }
  return null;
}

export function attachErrorHandler(httpServer: Server, host: string, port: number): void {
  httpServer.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      const address = (error as NodeJS.ErrnoException & { address?: string }).address || host;
      logger.error(`Canvas server port ${port} is already in use on ${formatHostForUrl(address)}.`);
    } else if (error.code === 'EACCES') {
      logger.error(`Canvas server cannot bind ${formatHostForUrl(host)}:${port}: permission denied.`);
    } else {
      logger.error('Failed to start canvas server:', error);
    }
    process.exit(1);
  });
}

export async function startServer(
  httpServer: Server,
  host: string,
  port: number,
): Promise<void> {
  const LOOPBACK_GUARD_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0', '::']);

  if (LOOPBACK_GUARD_HOSTS.has(host)) {
    const existingHost = await findExistingLoopbackListener(port);
    if (existingHost) {
      logger.error(
        `Refusing to start canvas server on ${formatHostForUrl(host)}:${port}: ` +
        `${formatHostForUrl(existingHost)}:${port} is already listening. ` +
        'This prevents duplicate IPv4/IPv6 canvas servers from splitting state.'
      );
      process.exit(1);
    }
  }

  attachErrorHandler(httpServer, host, port);

  await new Promise<void>((resolve) => {
    httpServer.listen(port, host, () => {
      const hostForUrl = formatHostForUrl(host);
      logger.info(`Canvas server running on http://${hostForUrl}:${port}`);
      logger.info(`WebSocket server running on ws://${hostForUrl}:${port}`);
      resolve();
    });
  });
}
