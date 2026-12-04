import type {
  GeoPoint,
  PlaceSearchResult,
  ReverseGeocodeResponse,
  RouteOption,
  RouteRequestBody,
  RouteResponse,
  RouteStep,
  SearchResponse
} from '@jatayu/api-contracts';

export interface GeocodingProvider {
  readonly name: string;
  search(query: string, limit: number, bias?: GeoPoint): Promise<SearchResponse>;
  reverse(point: GeoPoint): Promise<ReverseGeocodeResponse>;
}

export interface RoutingProvider {
  readonly name: string;
  calculateRoutes(request: RouteRequestBody): Promise<RouteResponse>;
}

export class UpstreamProviderError extends Error {
  public readonly statusCode: number;
  public readonly providerName: string;

  constructor(providerName: string, message: string, statusCode = 502) {
    super(message);
    this.providerName = providerName;
    this.statusCode = statusCode;
  }
}

const OSM_ATTRIBUTION = '© OpenStreetMap contributors (ODbL 1.0)';
const JATAYU_USER_AGENT = 'JATAYU-Navigation/0.2.0 (+https://github.com/abhinavgiri45/jatayu)';
const UPSTREAM_TIMEOUT_MS = 8000;

async function fetchJsonWithGuard(
  providerName: string,
  url: string
): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        'User-Agent': JATAYU_USER_AGENT,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    throw new UpstreamProviderError(
      providerName,
      isTimeout
        ? `${providerName} request timed out after ${UPSTREAM_TIMEOUT_MS / 1000}s.`
        : `Network failure communicating with ${providerName}.`,
      502
    );
  }

  if (!res.ok) {
    throw new UpstreamProviderError(
      providerName,
      `${providerName} returned HTTP ${res.status}. Public OSM services enforce strict rate limits and are not unlimited.`,
      502
    );
  }

  try {
    return await res.json();
  } catch {
    throw new UpstreamProviderError(
      providerName,
      `${providerName} returned an invalid non-JSON response.`,
      502
    );
  }
}

export class NominatimGeocodingProvider implements GeocodingProvider {
  public readonly name = 'Nominatim-Compatible (OpenStreetMap)';
  private readonly baseUrl: string;

  constructor(baseUrl = 'https://nominatim.openstreetmap.org') {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  public async search(query: string, limit: number, bias?: GeoPoint): Promise<SearchResponse> {
    const params = new URLSearchParams({
      q: query,
      format: 'jsonv2',
      addressdetails: '1',
      limit: String(limit)
    });

    if (bias) {
      const delta = 1.5;
      params.set(
        'viewbox',
        `${bias.longitude - delta},${bias.latitude + delta},${bias.longitude + delta},${bias.latitude - delta}`
      );
    } else {
      // India-first bounding box bias without blocking explicit global queries.
      params.set('viewbox', '68.1,37.1,97.4,6.7');
    }

    const raw = await fetchJsonWithGuard(
      this.name,
      `${this.baseUrl}/search?${params.toString()}`
    );

    if (!Array.isArray(raw)) {
      throw new UpstreamProviderError(
        this.name,
        `${this.name} returned an unexpected search response structure.`
      );
    }

    const results: PlaceSearchResult[] = raw
      .filter(
        (r): r is Record<string, any> =>
          typeof r === 'object' &&
          r !== null &&
          Number.isFinite(Number(r.lat)) &&
          Number.isFinite(Number(r.lon))
      )
      .map((r) => ({
        id: String(r.place_id ?? `${r.lat},${r.lon}`),
        name: String(r.name || r.display_name?.split(',')[0] || query),
        displayName: String(r.display_name ?? query),
        category: String(r.category ?? 'place'),
        type: String(r.type ?? 'unknown'),
        coordinates: {
          latitude: Number(r.lat),
          longitude: Number(r.lon)
        },
        boundingBox:
          Array.isArray(r.boundingbox) && r.boundingbox.length === 4
            ? [
                Number(r.boundingbox[0]),
                Number(r.boundingbox[1]),
                Number(r.boundingbox[2]),
                Number(r.boundingbox[3])
              ]
            : undefined,
        source: 'OpenStreetMap Nominatim',
        attribution: OSM_ATTRIBUTION
      }));

    return {
      query,
      results,
      count: results.length,
      provider: this.name,
      attribution: OSM_ATTRIBUTION,
      notice:
        results.length === 0
          ? 'No matching place was returned by the geocoding provider.'
          : undefined
    };
  }

  public async reverse(point: GeoPoint): Promise<ReverseGeocodeResponse> {
    const params = new URLSearchParams({
      lat: String(point.latitude),
      lon: String(point.longitude),
      format: 'jsonv2',
      addressdetails: '1'
    });

    const raw = await fetchJsonWithGuard(
      this.name,
      `${this.baseUrl}/reverse?${params.toString()}`
    );

    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      throw new UpstreamProviderError(
        this.name,
        `${this.name} returned an unexpected reverse-geocode response structure.`
      );
    }

    const row = raw as Record<string, any>;
    if (row.error || !Number.isFinite(Number(row.lat)) || !Number.isFinite(Number(row.lon))) {
      return {
        coordinates: point,
        place: null,
        found: false,
        provider: this.name,
        attribution: OSM_ATTRIBUTION,
        notice: 'No place found at these coordinates.'
      };
    }

    return {
      coordinates: point,
      found: true,
      place: {
        id: String(row.place_id ?? `${point.latitude},${point.longitude}`),
        name: String(row.name || row.display_name?.split(',')[0] || 'Selected location'),
        displayName: String(row.display_name ?? `${point.latitude}, ${point.longitude}`),
        category: String(row.category ?? 'place'),
        type: String(row.type ?? 'point'),
        coordinates: {
          latitude: Number(row.lat),
          longitude: Number(row.lon)
        },
        source: 'OpenStreetMap Nominatim',
        attribution: OSM_ATTRIBUTION
      },
      provider: this.name,
      attribution: OSM_ATTRIBUTION
    };
  }
}

function formatOsrmInstruction(step: Record<string, any>): string {
  const maneuver = step.maneuver ?? {};
  const type = String(maneuver.type ?? 'continue');
  const modifier = maneuver.modifier ? ` ${String(maneuver.modifier)}` : '';
  const road = step.name ? ` onto ${String(step.name)}` : '';
  if (type === 'depart') return `Head${modifier}${road}`;
  if (type === 'arrive') return 'Arrive at destination';
  return `${type.charAt(0).toUpperCase() + type.slice(1)}${modifier}${road}`;
}

export class OsrmRoutingProvider implements RoutingProvider {
  public readonly name = 'OSRM-Compatible (OpenStreetMap)';
  private readonly baseUrl: string;

  constructor(baseUrl = 'https://router.project-osrm.org') {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  public async calculateRoutes(request: RouteRequestBody): Promise<RouteResponse> {
    const osrmProfile = request.profile === 'walking' ? 'foot' : 'driving';
    const coordsPath = `${request.origin.longitude},${request.origin.latitude};${request.destination.longitude},${request.destination.latitude}`;
    const params = new URLSearchParams({
      alternatives: request.alternatives === false ? 'false' : 'true',
      steps: 'true',
      geometries: 'geojson',
      overview: 'full'
    });

    const raw = await fetchJsonWithGuard(
      this.name,
      `${this.baseUrl}/route/v1/${osrmProfile}/${coordsPath}?${params.toString()}`
    );

    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      throw new UpstreamProviderError(
        this.name,
        `${this.name} returned an unexpected routing response structure.`
      );
    }

    const payload = raw as Record<string, any>;
    if (payload.code !== 'Ok' || !Array.isArray(payload.routes) || payload.routes.length === 0) {
      return {
        origin: request.origin,
        destination: request.destination,
        profile: request.profile,
        routes: [],
        provider: this.name,
        attribution: OSM_ATTRIBUTION,
        voiceGuidanceImplemented: false,
        notice: String(payload.message ?? 'No route found between the selected points.')
      };
    }

    const routes: RouteOption[] = payload.routes.map((route: Record<string, any>, idx: number) => {
      const rawCoords: Array<[number, number]> = Array.isArray(route.geometry?.coordinates)
        ? route.geometry.coordinates
        : [];
      const geometry: Array<[number, number]> = rawCoords.map(([lon, lat]) => [lat, lon]);

      const legs: Array<Record<string, any>> = Array.isArray(route.legs) ? route.legs : [];
      const steps: RouteStep[] = legs.flatMap((leg) =>
        Array.isArray(leg.steps)
          ? leg.steps.map((s: Record<string, any>) => {
              const loc = Array.isArray(s.maneuver?.location) ? s.maneuver.location : [0, 0];
              return {
                instruction: formatOsrmInstruction(s),
                distanceMeters: Number(s.distance ?? 0),
                durationSeconds: Number(s.duration ?? 0),
                maneuverType: String(s.maneuver?.type ?? 'continue'),
                maneuverModifier: s.maneuver?.modifier ? String(s.maneuver.modifier) : undefined,
                location: {
                  latitude: Number(loc[1]),
                  longitude: Number(loc[0])
                }
              };
            })
          : []
      );

      const primarySummary = legs
        .map((l) => l.summary)
        .filter(Boolean)
        .join(' • ');

      return {
        id: `route-${idx + 1}`,
        summary: primarySummary || `Route ${idx + 1}`,
        profile: request.profile,
        distanceMeters: Number(route.distance ?? 0),
        durationSeconds: Number(route.duration ?? 0),
        geometry,
        steps
      };
    });

    return {
      origin: request.origin,
      destination: request.destination,
      profile: request.profile,
      routes,
      provider: this.name,
      attribution: OSM_ATTRIBUTION,
      voiceGuidanceImplemented: false
    };
  }
}
