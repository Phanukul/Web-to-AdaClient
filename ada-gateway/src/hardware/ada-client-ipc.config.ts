export type AdaClientTransport = 'http' | 'named-pipe';

export interface AdaClientTransportInput {
  transport?: string;
  pipeName?: string;
  sessionToken?: string;
  baseUrl?: string;
}

export interface AdaClientHttpTransportConfig {
  transport: 'http';
  baseUrl: string;
}

export interface AdaClientNamedPipeTransportConfig {
  transport: 'named-pipe';
  pipeName: string;
  sessionToken: string;
}

export type AdaClientTransportConfig =
  | AdaClientHttpTransportConfig
  | AdaClientNamedPipeTransportConfig;

const PIPE_NAME_PATTERN = /^[A-Za-z0-9._-]{1,120}$/;

export function resolveAdaClientTransportConfig(
  input: AdaClientTransportInput,
): AdaClientTransportConfig {
  const transport = normalizeTransport(input.transport, input.pipeName);

  if (transport === 'named-pipe') {
    const pipeName = normalizeRequired(
      input.pipeName,
      'ADA_CLIENT_PIPE_NAME is required when ADA_CLIENT_TRANSPORT=named-pipe',
    );
    if (!PIPE_NAME_PATTERN.test(pipeName)) {
      throw new Error(
        'ADA_CLIENT_PIPE_NAME must contain only letters, numbers, dot, underscore, or dash',
      );
    }

    const sessionToken = normalizeRequired(
      input.sessionToken,
      'ADA_CLIENT_SESSION_TOKEN is required when ADA_CLIENT_TRANSPORT=named-pipe',
    );
    if (sessionToken.length < 8) {
      throw new Error('ADA_CLIENT_SESSION_TOKEN must be at least 8 characters');
    }

    return { transport: 'named-pipe', pipeName, sessionToken };
  }

  const baseUrl = normalizeRequired(
    input.baseUrl,
    'ADA_CLIENT_BASE_URL is required when ADA_CLIENT_TRANSPORT=http',
  ).replace(/\/+$/, '');

  return { transport: 'http', baseUrl };
}

export function buildWindowsNamedPipePath(pipeName: string): string {
  if (!PIPE_NAME_PATTERN.test(pipeName)) {
    throw new Error(
      'ADA_CLIENT_PIPE_NAME must contain only letters, numbers, dot, underscore, or dash',
    );
  }
  return `\\\\.\\pipe\\${pipeName}`;
}

function normalizeTransport(
  value: string | undefined,
  pipeName: string | undefined,
): AdaClientTransport {
  const normalized = (value ?? '').trim().toLowerCase();
  if (normalized === 'named-pipe' || normalized === 'namedpipe' || normalized === 'pipe') {
    return 'named-pipe';
  }
  if (normalized === 'http' || normalized === 'https') {
    return 'http';
  }
  return pipeName?.trim() ? 'named-pipe' : 'http';
}

function normalizeRequired(value: string | undefined, message: string): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(message);
  }
  return trimmed;
}
