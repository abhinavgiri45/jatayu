export interface MapStyleConfig {
  id: string;
  label: string;
  description: string;
  urlTemplate: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string;
  tileFilterClass?: string;
}

/**
 * Configurable tile layers for JATAYU Web (Leaflet M1).
 * Uses keyless OpenStreetMap-compliant tile sources; Night mode applies a
 * lightweight CSS filter to OSM tiles so zero third-party API keys are needed.
 */
export const MAP_STYLE_LAYERS: ReadonlyArray<MapStyleConfig> = [
  {
    id: 'osm-standard',
    label: 'Standard',
    description: 'OpenStreetMap standard cartography',
    urlTemplate: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (ODbL 1.0)',
    maxZoom: 19,
    subdomains: 'abc'
  },
  {
    id: 'osm-cyclosm',
    label: 'Transit & Cycle',
    description: 'Detailed street, cycle & transit paths',
    urlTemplate: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Style: CyclOSM',
    maxZoom: 19,
    subdomains: 'abc'
  },
  {
    id: 'osm-night',
    label: 'Night',
    description: 'Low-glare dark navigation basemap',
    urlTemplate: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (ODbL 1.0)',
    maxZoom: 19,
    subdomains: 'abc',
    tileFilterClass: 'jatayu-night-tiles'
  }
];

export const DEFAULT_INDIA_CENTER: [number, number] = [22.5937, 78.9629];
export const DEFAULT_INDIA_ZOOM = 5;
