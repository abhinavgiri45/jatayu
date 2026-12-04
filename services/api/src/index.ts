import { Hono } from 'hono';
import { cors } from 'hono/cors';
import {
  OFFICIAL_NAVIC_CIVIL_SIGNALS,
  validateCoordinates,
  type ApiHealthResponse,
  type SatelliteSystem
} from '@jatayu/shared';

export interface Env {
  ENVIRONMENT?: string;
  ALLOWED_ORIGINS?: string;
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
  if (!raw) return ['https://jatayu.pages.dev'];
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

function isPagesPreviewOrigin(origin: string): boolean {
  return /^https:\/\/[a-z0-9-]+\.(jatayu|jatayu-5dm)\.pages\.dev$/i.test(origin);
}

export function createApp() {
  const app = new Hono<{ Bindings: Env }>();

  app.use('/api/*', async (c, next) => {
    const allowedOrigins = parseAllowedOrigins(c.env?.ALLOWED_ORIGINS);
    const corsMiddleware = cors({
      origin: (requestOrigin) => {
        if (!requestOrigin) return allowedOrigins[0] ?? 'https://jatayu.pages.dev';
        if (allowedOrigins.includes(requestOrigin) || isPagesPreviewOrigin(requestOrigin)) {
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

  app.get('/api/health', (c) => {
    const payload: ApiHealthResponse = {
      name: 'JATAYU',
      status: 'operational',
      version: API_VERSION
    };
    return c.json(payload, 200);
  });

  app.get('/api/v1/status', (c) => {
    return c.json(
      {
        service: 'jatayu-api',
        version: API_VERSION,
        milestone: 'M1-Foundation',
        environment: c.env?.ENVIRONMENT ?? 'production',
        timestampIso: new Date().toISOString(),
        capabilities: {
          healthEndpoint: true,
          coordinateValidation: true,
          navicReceiverHardwareIntegration: false,
          livePositionStreaming: false,
          satelliteConstellationTracking: false,
          routingEngine: false
        },
        positioningModel: {
          constellationAgnostic: true,
          primaryTargetInfrastructure: ['NAVIC', 'GAGAN'],
          realReceiverConnected: false
        },
        notice:
          'JATAYU Milestone 1 Foundation API is active. Real NavIC/GNSS hardware integration is not yet implemented.'
      },
      200
    );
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
        officialIsroReference: 'https://www.isro.gov.in/ISRO_EN/SatelliteNavigationServices.html',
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
