import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type {
  ApiStatusResponse,
  PositionStatusResponse,
  RouteRequestBody,
  RoutingProfile
} from '@jatayu/api-contracts';
import {
  OFFICIAL_NAVIC_CIVIL_SIGNALS,
  UnconnectedNavICPositionProvider,
  validateCoordinates,
  type ApiHealthResponse,
  type SatelliteSystem
} from '@jatayu/shared';
import {
  NominatimGeocodingProvider,
  OsrmRoutingProvider,
  UpstreamProviderError,
  type GeocodingProvider,
  type RoutingProvider
} from './providers.ts';

export interface Env {
  ENVIRONMENT?: string;
  ALLOWED_ORIGINS?: string;
  GEOCODING_BASE_URL?: string;
  ROUTING_BASE_URL?: string;
}

export interface AppDependencies {
  geocodingProvider?: GeocodingProvider;
  routingProvider?: RoutingProvider;
  /** Maximum requests per minute per client key inside an isolate (defaults to 60). */
  rateLimitPerMinute?: number;
}

class SlidingWindowLimiter {
  private readonly buckets = new Map<string, number[]>();
  private readonly maxPerMinute: number;

  constructor(maxPerMinute: number) {
    this.maxPerMinute = maxPerMinute;
  }

  public allow(key: string, nowMs = Date.now()): boolean {
    if (this.maxPerMinute <= 0) return true;
    const cutoff = nowMs - 60_000;
    const prev = (this.buckets.get(key) ?? []).filter((ts) => ts > cutoff);
    if (prev.length >= this.maxPerMinute) {
      this.buckets.set(key, prev);
      return false;
    }
    prev.push(nowMs);
    this.buckets.set(key, prev);
    return true;
  }
}

const VALID_SYSTEM_FILTERS: ReadonlySet<string> = new Set<SatelliteSystem>([
  'NAVIC',
  'GAGAN',
  'GLONASS',
  'GALILEO',
  'QZSS',
  'BDS',
  'GPS',
  'MULTI_GNSS'
]);

const API_VERSION = '0.1.0';

function parseAllowedOrigins(raw?: string): string[] {
  if (!raw) return ['https://jatayu-5dm.pages.dev', 'https://jatayu.pages.dev'];
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

function isAllowedDynamicOrigin(origin: string, env?: string): boolean {
  if (/^https:\/\/[a-z0-9-]+\.(jatayu|jatayu-5dm)\.pages\.dev$/i.test(origin)) {
    return true;
  }
  if (env !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return true;
  }
  return false;
}

export function createApp(deps?: AppDependencies) {
  const app = new Hono<{ Bindings: Env }>();
  const navicProvider = new UnconnectedNavICPositionProvider();
  const limiter = new SlidingWindowLimiter(deps?.rateLimitPerMinute ?? 60);

  const getGeocoder = (env?: Env): GeocodingProvider =>
    deps?.geocodingProvider ?? new NominatimGeocodingProvider(env?.GEOCODING_BASE_URL);

  const getRouter = (env?: Env): RoutingProvider =>
    deps?.routingProvider ?? new OsrmRoutingProvider(env?.ROUTING_BASE_URL);

  app.use('/api/*', async (c, next) => {
    const allowedOrigins = parseAllowedOrigins(c.env?.ALLOWED_ORIGINS);
    const corsMiddleware = cors({
      origin: (requestOrigin) => {
        if (!requestOrigin) return allowedOrigins[0] ?? 'https://jatayu-5dm.pages.dev';
        if (
          allowedOrigins.includes(requestOrigin) ||
          isAllowedDynamicOrigin(requestOrigin, c.env?.ENVIRONMENT)
        ) {
          return requestOrigin;
        }
        return '';
      },
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type'],
      maxAge: 86400
    });
    return corsMiddleware(c, next);
  });

  app.use('/api/v1/*', async (c, next) => {
    if (c.req.method === 'OPTIONS') return next();
    const clientIp = c.req.header('CF-Connecting-IP') ?? 'local';
    if (!limiter.allow(clientIp)) {
      return c.json(
        {
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message:
              'Too many requests in a short window. Public geocoding and routing services require rate limiting.'
          }
        },
        429
      );
    }
    return next();
  });

  app.get('/api/health', (c) => {
    const payload: ApiHealthResponse = {
      name: 'JATAYU',
      status: 'operational',
      version: API_VERSION
    };
    return c.json(payload, 200);
  });

  app.get('/api/v1/status', (c) => {
    const geocoder = getGeocoder(c.env);
    const router = getRouter(c.env);
    const payload: ApiStatusResponse = {
      service: 'jatayu-api',
      version: API_VERSION,
      milestone: 'M1-Foundation',
      environment: c.env?.ENVIRONMENT ?? 'production',
      timestampIso: new Date().toISOString(),
      capabilities: {
        healthEndpoint: true,
        coordinateValidation: true,
        placeSearch: true,
        reverseGeocode: true,
        routing: true,
        navicReceiverHardwareIntegration: false,
        voiceGuidance: false
      },
      providers: {
        geocoding: geocoder.name,
        routing: router.name,
        mapDataAttribution: '© OpenStreetMap contributors (ODbL 1.0)'
      },
      notice:
        'JATAYU Milestone 1 Foundation API is active. Real NavIC/GNSS hardware integration and voice TTS guidance are not yet implemented.'
    };
    return c.json(payload, 200);
  });

  app.get('/api/v1/position/status', (c) => {
    const status = navicProvider.getStatus();
    const payload: PositionStatusResponse = {
      endpoint: '/api/v1/position/status',
      automaticMode: 'NAVIC_UNAVAILABLE',
      navicFirstPolicy: true,
      navicAvailable: status.navicAvailable,
      receiverConnected: status.receiverConnected,
      requiresCompatibleReceiver: status.requiresCompatibleReceiver,
      requiresExternalReceiverSetupForUsers: false,
      gpsSilentlySubstituted: status.gpsSilentlySubstituted,
      browserGeolocationIsNavic: false,
      sourceState: 'NAVIC_UNAVAILABLE',
      freshnessSeconds: status.freshnessSeconds,
      accuracyMeters: null,
      officialReferences: [
        'https://www.isro.gov.in/SatelliteNavigationServices.html',
        'https://www.isro.gov.in/FAQ_Applications.html'
      ],
      message:
        'Built-in device location runs automatically on client devices without external receiver setup. Backend edge API does not receive satellite radio signals.'
    };
    return c.json(payload, 200);
  });

  app.get('/api/v1/search', async (c) => {
    const rawQuery = c.req.query('q')?.trim() ?? '';
    if (rawQuery.length < 2 || rawQuery.length > 120) {
      return c.json(
        {
          error: {
            code: 'INVALID_SEARCH_QUERY',
            message: 'Query parameter "q" must be between 2 and 120 characters.'
          }
        },
        400
      );
    }

    const limitRaw = c.req.query('limit');
    const limit = limitRaw ? Number(limitRaw) : 6;
    if (!Number.isInteger(limit) || limit < 1 || limit > 15) {
      return c.json(
        {
          error: {
            code: 'INVALID_LIMIT',
            message: 'Query parameter "limit" must be an integer between 1 and 15.'
          }
        },
        400
      );
    }

    const latRaw = c.req.query('lat');
    const lonRaw = c.req.query('lon');
    let bias: { latitude: number; longitude: number } | undefined;
    if (latRaw !== undefined || lonRaw !== undefined) {
      const check = validateCoordinates({
        latitude: Number(latRaw),
        longitude: Number(lonRaw),
        datum: 'WGS-84'
      });
      if (!check.valid) {
        return c.json(
          {
            error: {
              code: 'INVALID_BIAS_COORDINATES',
              message: check.errors.join(' ')
            }
          },
          400
        );
      }
      bias = { latitude: Number(latRaw), longitude: Number(lonRaw) };
    }

    try {
      const result = await getGeocoder(c.env).search(rawQuery, limit, bias);
      c.header('Cache-Control', 'public, max-age=120');
      return c.json(result, 200);
    } catch (err) {
      if (err instanceof UpstreamProviderError) {
        return c.json(
          { error: { code: 'GEOCODING_UPSTREAM_ERROR', message: err.message } },
          502
        );
      }
      throw err;
    }
  });

  app.get('/api/v1/reverse-geocode', async (c) => {
    const lat = Number(c.req.query('lat'));
    const lon = Number(c.req.query('lon'));
    const check = validateCoordinates({ latitude: lat, longitude: lon, datum: 'WGS-84' });

    if (!check.valid) {
      return c.json(
        {
          error: {
            code: 'INVALID_COORDINATES',
            message: check.errors.join(' ')
          }
        },
        400
      );
    }

    try {
      const result = await getGeocoder(c.env).reverse({ latitude: lat, longitude: lon });
      return c.json(result, 200);
    } catch (err) {
      if (err instanceof UpstreamProviderError) {
        return c.json(
          { error: { code: 'REVERSE_GEOCODE_UPSTREAM_ERROR', message: err.message } },
          502
        );
      }
      throw err;
    }
  });

  app.post('/api/v1/routes', async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json(
        { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
        400
      );
    }

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return c.json(
        {
          error: {
            code: 'INVALID_PAYLOAD',
            message: 'Request body must be a JSON object with origin, destination, and profile.'
          }
        },
        400
      );
    }

    const raw = body as Partial<RouteRequestBody>;
    const originCheck = validateCoordinates(
      raw.origin ? { ...raw.origin, datum: 'WGS-84' } : null
    );
    const destCheck = validateCoordinates(
      raw.destination ? { ...raw.destination, datum: 'WGS-84' } : null
    );

    if (!originCheck.valid || !destCheck.valid || !raw.origin || !raw.destination) {
      return c.json(
        {
          error: {
            code: 'INVALID_ROUTE_COORDINATES',
            message: [...originCheck.errors, ...destCheck.errors].join(' ')
          }
        },
        400
      );
    }

    const profile: RoutingProfile = raw.profile === 'walking' ? 'walking' : 'driving';
    if (raw.profile && raw.profile !== 'driving' && raw.profile !== 'walking') {
      return c.json(
        {
          error: {
            code: 'INVALID_PROFILE',
            message: 'Routing profile must be either "driving" or "walking".'
          }
        },
        400
      );
    }

    try {
      const result = await getRouter(c.env).calculateRoutes({
        origin: raw.origin,
        destination: raw.destination,
        profile,
        alternatives: raw.alternatives ?? true
      });
      return c.json(result, 200);
    } catch (err) {
      if (err instanceof UpstreamProviderError) {
        return c.json(
          { error: { code: 'ROUTING_UPSTREAM_ERROR', message: err.message } },
          502
        );
      }
      throw err;
    }
  });

  app.get('/api/v1/position', (c) => {
    const systemParam = c.req.query('system')?.toUpperCase();

    if (systemParam && !VALID_SYSTEM_FILTERS.has(systemParam)) {
      return c.json(
        {
          error: {
            code: 'INVALID_QUERY_PARAMETER',
            message: `Unsupported satellite system "${systemParam}".`,
            allowedSystems: Array.from(VALID_SYSTEM_FILTERS)
          }
        },
        400
      );
    }

    return c.json(
      {
        endpoint: '/api/v1/position',
        placeholder: true,
        implemented: false,
        receiverConnected: false,
        requestedSystem: systemParam ?? 'NAVIC',
        timestampIso: new Date().toISOString(),
        observation: null,
        coordinates: null,
        accuracy: null,
        notice:
          'Real NavIC/GNSS receiver integration is not yet implemented. This endpoint does not emit fabricated coordinates or accuracy metrics.'
      },
      200
    );
  });

  app.get('/api/v1/satellites', (c) => {
    const systemParam = c.req.query('system')?.toUpperCase();

    if (systemParam && !VALID_SYSTEM_FILTERS.has(systemParam)) {
      return c.json(
        {
          error: {
            code: 'INVALID_QUERY_PARAMETER',
            message: `Unsupported satellite system "${systemParam}".`,
            allowedSystems: Array.from(VALID_SYSTEM_FILTERS)
          }
        },
        400
      );
    }

    return c.json(
      {
        endpoint: '/api/v1/satellites',
        placeholder: true,
        implemented: false,
        receiverConnected: false,
        requestedSystem: systemParam ?? 'NAVIC',
        timestampIso: new Date().toISOString(),
        satellites: [],
        count: 0,
        notice:
          'Real NavIC/GNSS receiver integration is not yet implemented. No live satellite observations are available.'
      },
      200
    );
  });

  app.get('/api/v1/receiver-policy', (c) => {
    return c.json(
      {
        policy: 'JATAYU Official NavIC Integration Policy',
        officialIsroReference: 'https://www.isro.gov.in/SatelliteNavigationServices.html',
        navicProvidesHttpRestApi: false,
        realReceiverVerified: false,
        positioningDecoupledFromMapping: true,
        prioritizesIndianNavicWithoutGpsDependency: true,
        supportedInterfaces: {
          nmea0183TalkerIds: ['GI', 'GN'],
          rinexFormats: ['3.04', '4.00'],
          rinexConstellationCode: 'I'
        },
        civilSignals: OFFICIAL_NAVIC_CIVIL_SIGNALS
      },
      200
    );
  });

  app.post('/api/v1/validate-coordinates', async (c) => {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json(
        {
          error: {
            code: 'INVALID_JSON',
            message: 'Request body must be valid JSON.'
          }
        },
        400
      );
    }

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return c.json(
        {
          error: {
            code: 'INVALID_PAYLOAD',
            message: 'Request body must be a JSON object with latitude and longitude.'
          }
        },
        400
      );
    }

    const result = validateCoordinates(body as Record<string, unknown>);
    const statusCode = result.valid ? 200 : 400;

    return c.json(
      {
        valid: result.valid,
        withinNavicPrimaryCoverage: result.withinNavicPrimaryCoverage,
        errors: result.errors,
        warnings: result.warnings
      },
      statusCode
    );
  });

  app.notFound((c) => {
    return c.json(
      {
        error: {
          code: 'NOT_FOUND',
          message: `Route ${c.req.method} ${c.req.path} does not exist on JATAYU API.`,
          availableEndpoints: [
            'GET /api/health',
            'GET /api/v1/status',
            'GET /api/v1/search',
            'GET /api/v1/reverse-geocode',
            'POST /api/v1/routes',
            'GET /api/v1/position/status',
            'GET /api/v1/position',
            'GET /api/v1/satellites',
            'GET /api/v1/receiver-policy',
            'POST /api/v1/validate-coordinates'
          ]
        }
      },
      404
    );
  });

  app.onError((err, c) => {
    console.error('JATAYU API unhandled error:', err);
    return c.json(
      {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected internal error occurred.'
        }
      },
      500
    );
  });

  return app;
}

const app = createApp();
export default app;
