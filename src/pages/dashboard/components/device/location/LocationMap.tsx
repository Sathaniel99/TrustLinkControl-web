import { useEffect, useMemo, useState } from 'react';
import type * as GeoJSON from 'geojson';
import { Map as MapCanvas, MapControls, MapGeoJSON, MapMarker, MapPopup, MarkerContent, MarkerTooltip, useMap, type MapGeoJSONEvent, type MapStyleOption, type MapViewport } from '@/components/ui/map';
import { circlePolygon, DEFAULT_MAP_CENTER, geofenceFeature, satelliteStyle } from '@/pages/dashboard/lib/device-map';
import type { FenceProperties, Geofence, MapLayer } from '@/pages/dashboard/types';

/** Mantiene el lienzo dimensionado alrededor de ventanas redimensionables. */
export function MapResizer() {
  const { map } = useMap();
  useEffect(() => {
    if (!map || typeof ResizeObserver === 'undefined') return;
    const node = map.getContainer();
    if (!node) return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map.resize());
    });
    observer.observe(node);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [map]);
  return null;
}

export function LocationMap({ lat, lon, accuracy, layer, geofences, onLocate }: {
  lat?: number; lon?: number; accuracy?: number; layer: MapLayer; geofences: Geofence[];
  onLocate: () => void | Promise<void>;
}) {
  const hasCoords = typeof lat === 'number' && typeof lon === 'number';
  const [viewport, setViewport] = useState<MapViewport>(() => ({
    center: hasCoords ? [lon as number, lat as number] : DEFAULT_MAP_CENTER,
    zoom: hasCoords ? 15 : 2,
    bearing: 0,
    pitch: 0,
  }));
  const [hoveredFence, setHoveredFence] = useState<FenceProperties | null>(null);

  useEffect(() => {
    if (!hasCoords) return;
    setViewport((current) => ({
      ...current,
      center: [lon as number, lat as number],
      zoom: Math.max(current.zoom, 15),
    }));
  }, [hasCoords, lat, lon]);

  const mapStyles = useMemo<{ light?: MapStyleOption; dark?: MapStyleOption } | undefined>(
    () => layer === 'satellite' ? { light: satelliteStyle, dark: satelliteStyle } : undefined,
    [layer],
  );
  const theme = layer === 'dark' ? 'dark' : 'light';

  const accuracyData = useMemo<GeoJSON.FeatureCollection>(() => {
    if (!hasCoords || typeof accuracy !== 'number' || accuracy <= 0) {
      return { type: 'FeatureCollection', features: [] };
    }
    return {
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [circlePolygon(lat as number, lon as number, Math.min(accuracy, 5000))],
        },
      }],
    };
  }, [accuracy, hasCoords, lat, lon]);

  const insideGeofenceData = useMemo<GeoJSON.FeatureCollection<GeoJSON.Polygon, FenceProperties>>(
    () => ({
      type: 'FeatureCollection',
      features: geofences.filter((fence) => fence.inside).map(geofenceFeature),
    }),
    [geofences],
  );

  const outsideGeofenceData = useMemo<GeoJSON.FeatureCollection<GeoJSON.Polygon, FenceProperties>>(
    () => ({
      type: 'FeatureCollection',
      features: geofences.filter((fence) => !fence.inside).map(geofenceFeature),
    }),
    [geofences],
  );

  const onFenceHover = (event: MapGeoJSONEvent<FenceProperties> | null) => {
    setHoveredFence(event?.feature.properties ?? null);
  };

  return (
    <div className="h-full min-h-[260px] w-full overflow-hidden rounded-xl border border-border bg-muted">
      <MapCanvas viewport={viewport} onViewportChange={setViewport} theme={theme} styles={mapStyles}>
        <MapResizer />
        <MapControls
          position="top-right"
          showZoom
          showCompass
          showLocate
          showFullscreen
          onLocate={onLocate}
        />
        {accuracyData.features.length > 0 && (
          <MapGeoJSON
            id="location-accuracy"
            data={accuracyData}
            fillPaint={{ 'fill-color': '#7ba8f4', 'fill-opacity': 0.14 }}
            linePaint={{ 'line-color': '#7ba8f4', 'line-width': 1 }}
          />
        )}
        {insideGeofenceData.features.length > 0 && (
          <MapGeoJSON<FenceProperties>
            id="location-geofences-inside"
            data={insideGeofenceData}
            promoteId="id"
            interactive
            onHover={onFenceHover}
            fillPaint={{ 'fill-color': '#10b981', 'fill-opacity': 0.1 }}
            linePaint={{ 'line-color': '#10b981', 'line-width': 2, 'line-dasharray': [2, 2] }}
          />
        )}
        {outsideGeofenceData.features.length > 0 && (
          <MapGeoJSON<FenceProperties>
            id="location-geofences-outside"
            data={outsideGeofenceData}
            promoteId="id"
            interactive
            onHover={onFenceHover}
            fillPaint={{ 'fill-color': '#e99c69', 'fill-opacity': 0.1 }}
            linePaint={{ 'line-color': '#e99c69', 'line-width': 2, 'line-dasharray': [2, 2] }}
          />
        )}
        {hoveredFence && (
          <MapPopup longitude={hoveredFence.lon} latitude={hoveredFence.lat} closeOnClick={false}>
            <div className="text-xs font-medium">{hoveredFence.label} · {hoveredFence.radius} m</div>
          </MapPopup>
        )}
        {hasCoords && (
          <MapMarker longitude={lon as number} latitude={lat as number}>
            <MarkerContent>
              <div className="size-[18px] rounded-full border-[3px] border-white bg-emerald-500 shadow-[0_0_0_2px_rgba(16,185,129,.45)]" />
            </MarkerContent>
            <MarkerTooltip>
              {`${(lat as number).toFixed(5)}, ${(lon as number).toFixed(5)}${typeof accuracy === 'number' ? ` · ±${accuracy} m` : ''}`}
            </MarkerTooltip>
          </MapMarker>
        )}
      </MapCanvas>
    </div>
  );
}
