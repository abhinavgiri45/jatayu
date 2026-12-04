/**
 * JATAYU Shared API Contracts (v1)
 * Consumed consistently by JATAYU Web, JATAYU PC (reference JSON schemas),
 * JATAYU Mobile (reference JSON schemas), and the Cloudflare Workers backend.
 * Licence: GNU GPL-3.0-or-later
 */

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export type RoutingProfile = 'driving' | 'walking';

export interface ApiStatusResponse {
  service: 'jatayu-api';
  version: string;
  milestone: string;
  environment: string;
  timestampIso: string;
  capabilities: {
    healthEndpoint: boolean;
    coordinateValidation: boolean;
    placeSearch: boolean;
    reverseGeocode: boolean;
    routing: boolean;
    navicReceiverHardwareIntegration: boolean;
    voiceGuidance: boolean;
  };
  providers: {
    geocoding: string;
    routing: string;
    mapDataAttribution: string;
  };
  notice: string;
}

export interface PlaceSearchResult {
  id: string;
  name: string;
  displayName: string;
  category: string;
  type: string;
  coordinates: GeoPoint;
  boundingBox?: [number, number, number, number];
  source: string;
  attribution: string;
}

export interface SearchResponse {
  query: string;
  results: PlaceSearchResult[];
  count: number;
  provider: string;
  attribution: string;
  notice?: string;
}

export interface ReverseGeocodeResponse {
  coordinates: GeoPoint;
  place: PlaceSearchResult | null;
  found: boolean;
  provider: string;
  attribution: string;
  notice?: string;
}

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  maneuverType: string;
  maneuverModifier?: string;
  location: GeoPoint;
}

export interface RouteOption {
  id: string;
  summary: string;
  profile: RoutingProfile;
  distanceMeters: number;
  durationSeconds: number;
  /** Ordered [latitude, longitude] coordinates for map polyline rendering. */
  geometry: Array<[number, number]>;
  steps: RouteStep[];
}

export interface RouteRequestBody {
  origin: GeoPoint;
  destination: GeoPoint;
  profile: RoutingProfile;
  alternatives?: boolean;
}

export interface RouteResponse {
  origin: GeoPoint;
  destination: GeoPoint;
  profile: RoutingProfile;
  routes: RouteOption[];
  provider: string;
  attribution: string;
  voiceGuidanceImplemented: false;
  notice?: string;
}

export type AutomaticPositioningMode =
  | 'NAVIC_VERIFIED'
  | 'DEVICE_LOCATION'
  | 'NAVIC_UNAVAILABLE'
  | 'LOCATION_PERMISSION_REQUIRED';

export type PositionSourceState =
  | 'NAVIC_UNAVAILABLE'
  | 'DEVICE_GEOLOCATION_OPTIONAL'
  | 'SIMULATOR_ONLY';

export interface PositionStatusResponse {
  endpoint: '/api/v1/position/status';
  automaticMode: AutomaticPositioningMode;
  navicFirstPolicy: true;
  navicAvailable: boolean;
  receiverConnected: boolean;
  requiresCompatibleReceiver: boolean;
  requiresExternalReceiverSetupForUsers: false;
  gpsSilentlySubstituted: false;
  browserGeolocationIsNavic: false;
  sourceState: PositionSourceState;
  freshnessSeconds: number | null;
  accuracyMeters: number | null;
  officialReferences: ReadonlyArray<string>;
  message: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
