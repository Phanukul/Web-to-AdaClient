import { Injectable } from '@nestjs/common';
import { createConnection } from 'net';
import type { Socket } from 'net';
import type { AdaClientNamedPipeTransportConfig } from './ada-client-ipc.config';
import { buildWindowsNamedPipePath } from './ada-client-ipc.config';

type PipeRequestKind = 'command' | 'printJob';

interface PipeResponse {
  ok?: boolean;
  status?: number;
  message?: string;
  body?: unknown;
}

@Injectable()
export class AdaClientNamedPipeClient {
  async send(
    config: AdaClientNamedPipeTransportConfig,
    kind: PipeRequestKind,
    payload: Record<string, unknown>,
    requestId: string,
    timeoutMs: number,
  ): Promise<string> {
    const pipePath = buildWindowsNamedPipePath(config.pipeName);
    const wireRequest = {
      protocol: 'AdaClientPipe/1',
      token: config.sessionToken,
      requestId,
      kind,
      payload,
    };

    const raw = await this.sendLine(pipePath, JSON.stringify(wireRequest), timeoutMs);
    const response = this.parseResponse(raw, requestId);
    if (response.ok === false) {
      throw new Error(
        `AdaClient IPC ${response.status ?? 500}: ${response.message ?? 'request failed'}`,
      );
    }
    return JSON.stringify(response.body ?? { ok: true });
  }

  private sendLine(
    pipePath: string,
    line: string,
    timeoutMs: number,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      let settled = false;
      let buffer = '';
      let socket: Socket | undefined;

      const timer = setTimeout(() => {
        finish(new Error(`AdaClient IPC timeout after ${timeoutMs}ms`));
      }, timeoutMs);

      const finish = (err?: Error, value?: string) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        socket?.destroy();
        if (err) {
          reject(err);
        } else {
          resolve(value ?? '');
        }
      };

      socket = createConnection(pipePath, () => {
        socket?.write(`${line}\n`);
      });
      socket.setEncoding('utf8');
      socket.on('data', (chunk) => {
        buffer += chunk;
        const newline = buffer.indexOf('\n');
        if (newline >= 0) {
          finish(undefined, buffer.slice(0, newline));
        }
      });
      socket.on('error', (err) => finish(err));
      socket.on('end', () => {
        if (buffer.trim()) {
          finish(undefined, buffer.trim());
        } else {
          finish(new Error('AdaClient IPC closed without a response'));
        }
      });
    });
  }

  private parseResponse(raw: string, requestId: string): PipeResponse {
    try {
      return JSON.parse(raw) as PipeResponse;
    } catch {
      throw new Error(
        `AdaClient IPC returned non-JSON (requestId=${requestId}): ${raw.slice(0, 200)}`,
      );
    }
  }
}
