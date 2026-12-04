import type {
  ApiErrorEnvelope,
  ApiStatusResponse,
  GeoPoint,
  PositionStatusResponse,
  ReverseGeocodeResponse,
  RouteRequestBody,
  RouteResponse,
  SearchResponse
} from '@jatayu/api-contracts';

function resolveDefaultApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');

  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://127.0.0.1:8787';
    }
  }
  return 'https://jatayu-api.abhinavgiri370.workers.dev';
}

export const API_BASE_URL = resolveDefaultApiBaseUrl();
export const GITHUB_REPO_URL = 'https://github.com/abhinavgiri45/jatayu';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.headers ?? {})
    }
  });

  let data: T | ApiErrorEnvelope;
  try {
    data = (await res.json()) as T | ApiErrorEnvelope;
  } catch {
    throw new Error(`Invalid response received from backend (${res.status}).`);
  }

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? (data as ApiErrorEnvelope).error.message
        : `Request failed with HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function searchPlaces(
  query: string,
  bias?: GeoPoint,
  limit = 6,
  signal?: AbortSignal
): Promise<SearchResponse> {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  if (bias) {
    params.set('lat', String(bias.latitude));
    params.set('lon', String(bias.longitude));
  }
  return requestJson<SearchResponse>(`/api/v1/search?${params.toString()}`, { signal });
}

export async function reverseGeocode(
  point: GeoPoint,
  signal?: AbortSignal
): Promise<ReverseGeocodeResponse> {
  const params = new URLSearchParams({
    lat: String(point.latitude),
    lon: String(point.longitude)
  });
  return requestJson<ReverseGeocodeResponse>(`/api/v1/reverse-geocode?${params.toString()}`, {
    signal
  });
}

export async function calculateRoutes(
  body: RouteRequestBody,
  signal?: AbortSignal
): Promise<RouteResponse> {
  return requestJson<RouteResponse>('/api/v1/routes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal
  });
}

export async function fetchPositionStatus(): Promise<PositionStatusResponse> {
  return requestJson<PositionStatusResponse>('/api/v1/position/status');
}

export async function fetchApiStatus(): Promise<ApiStatusResponse> {
  return requestJson<ApiStatusResponse>('/api/v1/status');
}
