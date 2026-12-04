import { memo, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { GeoPoint, RouteOption } from '@jatayu/api-contracts';
import type { MapStyleConfig } from '../config/mapStyles';

interface MapCanvasProps {
  center: [number, number];
  zoom: number;
  styleConfig: MapStyleConfig;
  showIndiaBoundary: boolean;
  userPoint: GeoPoint | null;
  originPoint: GeoPoint | null;
  destinationPoint: GeoPoint | null;
  routes: RouteOption[];
  selectedRouteId: string | null;
  followUser: boolean;
  onMapReady: (map: L.Map) => void;
  onMapClick: (point: GeoPoint) => void;
  onSelectRoute: (routeId: string) => void;
}

export const MapCanvas = memo(function MapCanvas({
  center,
  zoom,
  styleConfig,
  showIndiaBoundary,
  userPoint,
  originPoint,
  destinationPoint,
  routes,
  selectedRouteId,
  followUser,
  onMapReady,
  onMapClick,
  onSelectRoute
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const boundaryGroupRef = useRef<L.LayerGroup | null>(null);
  const boundaryGeoJsonRef = useRef<GeoJSON.FeatureCollection | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const originMarkerRef = useRef<L.CircleMarker | null>(null);
  const destMarkerRef = useRef<L.CircleMarker | null>(null);
  const routeLayersRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: false
    });

    const boundaryPane = map.createPane('indiaBoundaryPane');
    boundaryPane.style.zIndex = '360';
    boundaryPane.style.pointerEvents = 'none';

    const tiles = L.tileLayer(styleConfig.urlTemplate, {
      attribution: styleConfig.attribution,
      maxZoom: styleConfig.maxZoom,
      subdomains: styleConfig.subdomains ?? 'abc',
      className: styleConfig.tileFilterClass ?? ''
    }).addTo(map);

    const boundaryGroup = L.layerGroup().addTo(map);
    const routeGroup = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onMapClickRef.current({
        latitude: Number(e.latlng.lat.toFixed(6)),
        longitude: Number(e.latlng.lng.toFixed(6))
      });
    });

    mapRef.current = map;
    tileLayerRef.current = tiles;
    boundaryGroupRef.current = boundaryGroup;
    routeLayersRef.current = routeGroup;
    onMapReady(map);

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      boundaryGroupRef.current = null;
      routeLayersRef.current = null;
      userMarkerRef.current = null;
      originMarkerRef.current = null;
      destMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = boundaryGroupRef.current;
    if (!map || !group) return;

    let cancelled = false;

    const renderBoundary = (geojson: GeoJSON.FeatureCollection) => {
      if (cancelled || !boundaryGroupRef.current) return;
      boundaryGroupRef.current.clearLayers();
      if (!showIndiaBoundary) return;

      L.geoJSON(geojson, {
        pane: 'indiaBoundaryPane',
        interactive: false,
        style: {
          color: '#ffffff',
          weight: 4.5,
          opacity: 0.78,
          fillOpacity: 0
        }
      }).addTo(boundaryGroupRef.current);

      L.geoJSON(geojson, {
        pane: 'indiaBoundaryPane',
        interactive: false,
        style: {
          color: '#1e3a8a',
          weight: 2.2,
          opacity: 0.92,
          fillColor: '#ffedd5',
          fillOpacity: 0.04
        }
      }).addTo(boundaryGroupRef.current);
    };

    if (!showIndiaBoundary) {
      group.clearLayers();
      return;
    }

    if (boundaryGeoJsonRef.current) {
      renderBoundary(boundaryGeoJsonRef.current);
    } else {
      fetch('/data/india-boundary.geojson')
        .then((res) => (res.ok ? res.json() : null))
        .then((data: GeoJSON.FeatureCollection | null) => {
          if (data) {
            boundaryGeoJsonRef.current = data;
            renderBoundary(data);
          }
        })
        .catch(() => {
          // Boundary overlay fails silently if static asset is unavailable.
        });
    }

    return () => {
      cancelled = true;
    };
  }, [showIndiaBoundary]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer(styleConfig.urlTemplate, {
      attribution: styleConfig.attribution,
      maxZoom: styleConfig.maxZoom,
      subdomains: styleConfig.subdomains ?? 'abc',
      className: styleConfig.tileFilterClass ?? ''
    }).addTo(map);
  }, [styleConfig]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userPoint) {
      if (!userMarkerRef.current) {
        userMarkerRef.current = L.circleMarker([userPoint.latitude, userPoint.longitude], {
          radius: 8,
          color: '#ffffff',
          weight: 3,
          fillColor: '#0284c7',
          fillOpacity: 1
        }).addTo(map);
      } else {
        userMarkerRef.current.setLatLng([userPoint.latitude, userPoint.longitude]);
      }

      if (followUser) {
        map.setView([userPoint.latitude, userPoint.longitude], Math.max(map.getZoom(), 15), {
          animate: true
        });
      }
    } else if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }
  }, [userPoint, followUser]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (originPoint) {
      if (!originMarkerRef.current) {
        originMarkerRef.current = L.circleMarker([originPoint.latitude, originPoint.longitude], {
          radius: 7,
          color: '#0f172a',
          weight: 2.5,
          fillColor: '#10b981',
          fillOpacity: 0.95
        }).addTo(map);
      } else {
        originMarkerRef.current.setLatLng([originPoint.latitude, originPoint.longitude]);
      }
    } else if (originMarkerRef.current) {
      map.removeLayer(originMarkerRef.current);
      originMarkerRef.current = null;
    }
  }, [originPoint]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (destinationPoint) {
      if (!destMarkerRef.current) {
        destMarkerRef.current = L.circleMarker(
          [destinationPoint.latitude, destinationPoint.longitude],
          {
            radius: 9,
            color: '#ffffff',
            weight: 3,
            fillColor: '#ea580c',
            fillOpacity: 1
          }
        ).addTo(map);
      } else {
        destMarkerRef.current.setLatLng([destinationPoint.latitude, destinationPoint.longitude]);
      }
    } else if (destMarkerRef.current) {
      map.removeLayer(destMarkerRef.current);
      destMarkerRef.current = null;
    }
  }, [destinationPoint]);

  useEffect(() => {
    const map = mapRef.current;
    const group = routeLayersRef.current;
    if (!map || !group) return;

    group.clearLayers();
    if (routes.length === 0) return;

    // Draw alternatives underneath, then selected route on top.
    const sorted = [...routes].sort((a, b) =>
      a.id === selectedRouteId ? 1 : b.id === selectedRouteId ? -1 : 0
    );

    let activeBounds: L.LatLngBounds | null = null;

    for (const route of sorted) {
      const isSelected = route.id === selectedRouteId;
      const line = L.polyline(route.geometry, {
        color: isSelected ? '#ea580c' : '#64748b',
        weight: isSelected ? 6 : 4,
        opacity: isSelected ? 0.92 : 0.55
      });
      line.on('click', () => onSelectRoute(route.id));
      line.addTo(group);

      if (isSelected) {
        activeBounds = line.getBounds();
      }
    }

    if (activeBounds && !followUser) {
      map.fitBounds(activeBounds, { padding: [70, 70], maxZoom: 15 });
    }
  }, [routes, selectedRouteId, followUser, onSelectRoute]);

  return (
    <div
      ref={containerRef}
      className="map-canvas"
      aria-label="JATAYU interactive navigation map"
    />
  );
});
