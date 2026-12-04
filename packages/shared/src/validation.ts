import type { Coordinates, GnssReceiverInput } from './types.js';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  withinNavicPrimaryCoverage: boolean;
}

/**
 * NavIC primary service region spans roughly 1,500 km around India's borders
 * (~30°S to 50°N latitude, 30°E to 130°E longitude).
 */
export const NAVIC_PRIMARY_COVERAGE_BOUNDS = {
  minLatitude: -30,
  maxLatitude: 50,
  minLongitude: 30,
  maxLongitude: 130
} as const;

export function isWithinNavicPrimaryCoverage(lat: number, lon: number): boolean {
  return (
    lat >= NAVIC_PRIMARY_COVERAGE_BOUNDS.minLatitude &&
    lat <= NAVIC_PRIMARY_COVERAGE_BOUNDS.maxLatitude &&
    lon >= NAVIC_PRIMARY_COVERAGE_BOUNDS.minLongitude &&
    lon <= NAVIC_PRIMARY_COVERAGE_BOUNDS.maxLongitude
  );
}

/**
 * Validates WGS-84 coordinates and checks whether they fall within NavIC's
 * documented primary coverage footprint.
 */
export function validateCoordinates(coords: Partial<Coordinates> | null | undefined): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!coords) {
    return {
      valid: false,
      errors: ['Coordinates payload is required.'],
      warnings,
      withinNavicPrimaryCoverage: false
    };
  }

  const { latitude, longitude, altitudeMeters, datum } = coords;

  if (typeof latitude !== 'number' || !Number.isFinite(latitude)) {
    errors.push('Latitude must be a finite number.');
  } else if (latitude < -90 || latitude > 90) {
    errors.push('Latitude must be between -90 and +90 degrees.');
  }

  if (typeof longitude !== 'number' || !Number.isFinite(longitude)) {
    errors.push('Longitude must be a finite number.');
  } else if (longitude < -180 || longitude > 180) {
    errors.push('Longitude must be between -180 and +180 degrees.');
  }

  if (altitudeMeters !== undefined && altitudeMeters !== null) {
    if (typeof altitudeMeters !== 'number' || !Number.isFinite(altitudeMeters)) {
      errors.push('Altitude must be a finite number when provided.');
    } else if (altitudeMeters < -500 || altitudeMeters > 100000) {
      errors.push('Altitude must be between -500 m and 100,000 m.');
    }
  }

  if (datum && datum !== 'WGS-84') {
    errors.push(`Unsupported geodetic datum "${datum}". Expected "WGS-84".`);
  }

  const withinCoverage =
    errors.length === 0 && typeof latitude === 'number' && typeof longitude === 'number'
      ? isWithinNavicPrimaryCoverage(latitude, longitude)
      : false;

  if (errors.length === 0 && !withinCoverage) {
    warnings.push(
      'Coordinates are outside the NavIC primary service region (30°S–50°N, 30°E–130°E).'
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    withinNavicPrimaryCoverage: withinCoverage
  };
}

/** Validates generic GNSS/NavIC receiver input frames before engine processing. */
export function validateReceiverInput(input: GnssReceiverInput | null | undefined): ValidationResult {
  if (!input) {
    return {
      valid: false,
      errors: ['Receiver input packet is required.'],
      warnings: [],
      withinNavicPrimaryCoverage: false
    };
  }

  const coordResult = validateCoordinates(input.coordinates);
  const errors = [...coordResult.errors];
  const warnings = [...coordResult.warnings];

  if (!input.receiverId || input.receiverId.trim().length === 0) {
    errors.push('receiverId must be a non-empty string.');
  }

  if (!Array.isArray(input.systemsDetected) || input.systemsDetected.length === 0) {
    errors.push('systemsDetected must list at least one satellite system identifier.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    withinNavicPrimaryCoverage: coordResult.withinNavicPrimaryCoverage
  };
}
