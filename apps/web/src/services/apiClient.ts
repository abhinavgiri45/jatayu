export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || 'https://jatayu-api.abhinavgiri370.workers.dev';

export const GITHUB_REPO_URL = 'https://github.com/abhinavgiri45/jatayu';

export interface ApiProbeResult {
  endpoint: string;
  ok: boolean;
  statusCode: number | null;
  latencyMs: number;
  payload: unknown;
  errorMessage?: string;
}

export async function probeApiEndpoint(baseUrl: string, path: string): Promise<ApiProbeResult> {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const url = `${cleanBase}${path}`;
  const started = performance.now();

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' }
    });
    const latencyMs = Math.round(performance.now() - started);
    const payload = await response.json();
    return {
      endpoint: url,
      ok: response.ok,
      statusCode: response.status,
      latencyMs,
      payload
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - started);
    return {
      endpoint: url,
      ok: false,
      statusCode: null,
      latencyMs,
      payload: null,
      errorMessage: err instanceof Error ? err.message : 'Network request failed'
    };
  }
}
