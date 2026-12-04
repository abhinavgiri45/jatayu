import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { NAVIC_PRIMARY_COVERAGE_BOUNDS } from '@jatayu/shared';

interface LeafletMapViewProps {
  latitude: number;
  longitude: number;
  label: string;
  showNavicBounds: boolean;
}

export function LeafletMapView({
  latitude,
  longitude,
  label,
  showNavicBounds
}: LeafletMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const boundsRectRef = useRef<L.Rectangle | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [latitude, longitude],
      zoom: 6,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (ODbL)',
      maxZoom: 19
    }).addTo(map);

    const marker = L.circleMarker([latitude, longitude], {
      radius: 9,
      color: '#22D3EE',
      weight: 3,
      fillColor: '#FF8A1D',
      fillOpacity: 0.9
    })
      .addTo(map)
      .bindPopup(`<strong>SIMULATED POSITION</strong><br/>${label}`);

    const boundsRect = L.rectangle(
      [
        [NAVIC_PRIMARY_COVERAGE_BOUNDS.minLatitude, NAVIC_PRIMARY_COVERAGE_BOUNDS.minLongitude],
        [NAVIC_PRIMARY_COVERAGE_BOUNDS.maxLatitude, NAVIC_PRIMARY_COVERAGE_BOUNDS.maxLongitude]
      ],
      {
        color: '#FF8A1D',
        weight: 1.5,
        dashArray: '6 4',
        fillColor: '#FF8A1D',
        fillOpacity: 0.04
      }
    );

    if (showNavicBounds) {
      boundsRect.addTo(map);
    }

    mapRef.current = map;
    markerRef.current = marker;
    boundsRectRef.current = boundsRect;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      boundsRectRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    marker.setLatLng([latitude, longitude]);
    marker.setPopupContent(
      `<strong>SIMULATED POSITION (M1)</strong><br/>${label}<br/>${latitude.toFixed(5)}°, ${longitude.toFixed(5)}°`
    );
    map.panTo([latitude, longitude], { animate: true });
  }, [latitude, longitude, label]);

  useEffect(() => {
    const map = mapRef.current;
    const rect = boundsRectRef.current;
    if (!map || !rect) return;

    if (showNavicBounds && !map.hasLayer(rect)) {
      rect.addTo(map);
    } else if (!showNavicBounds && map.hasLayer(rect)) {
      map.removeLayer(rect);
    }
  }, [showNavicBounds]);

  return (
    <div
      ref={containerRef}
      className="leaflet-frame"
      aria-label="OpenStreetMap interactive view displaying simulated JATAYU position"
    />
  );
}
