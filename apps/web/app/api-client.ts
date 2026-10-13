import { dispatchDemoRequest } from './demo-repository';
import { isDemoMode } from './demo-mode';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload: Record<string, unknown>,
  ) {
    super(message);
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (isDemoMode) {
    const demo = dispatchDemoRequest(path, init);
    if (demo.handled) {
      if (demo.status < 200 || demo.status >= 300) {
        const issues = demo.payload.issues as
          Array<{ message: string }> | undefined;
        const details = issues?.map((issue) => issue.message).join(' ');
        throw new ApiError(
          [String(demo.payload.error ?? 'The request failed.'), details]
            .filter(Boolean)
            .join(' '),
          demo.status,
          demo.payload,
        );
      }
      return demo.payload as T;
    }
  }
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      credentials: 'same-origin',
      headers: {
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new Error('Could not reach the NEXUS API. Check that it is running.');
  }

  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    issues?: Array<{ message: string }>;
    [key: string]: unknown;
  };
  if (!response.ok) {
    const details = payload.issues?.map((issue) => issue.message).join(' ');
    throw new ApiError(
      [payload.error ?? 'The request failed.', details]
        .filter(Boolean)
        .join(' '),
      response.status,
      payload,
    );
  }
  return payload as T;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
