import type * as GeoJSON from 'geojson';
import type { MapStyleOption } from '@/components/ui/map';
import type { FenceProperties, Geofence } from '@/pages/dashboard/types';

const EARTH_RADIUS_M = 6378137;
export const DEFAULT_MAP_CENTER: [number, number] = [-3.7038, 40.4168];

export const satelliteStyle: MapStyleOption = {
  version: 8,
  sources: {
    satellite: {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      attribution: 'Tiles © Esri',
    },
  },
  layers: [{ id: 'satellite', type: 'raster', source: 'satellite' }],
};


/** Círculo aproximado en GeoJSON para que MapLibre lo pinte como polígono. */
export function circlePolygon(lat: number, lon: number, radiusMeters: number): [number, number][] {
  const radius = Math.max(0, Math.min(radiusMeters, 10000));
  const latRad = lat * Math.PI / 180;
  const cosLat = Math.max(Math.cos(latRad), 0.0001);
  const dLat = (radius / EARTH_RADIUS_M) * 180 / Math.PI;
  const dLon = (radius / (EARTH_RADIUS_M * cosLat)) * 180 / Math.PI;
  const ring: [number, number][] = [];
  for (let index = 0; index < 64; index += 1) {
    const angle = (index / 64) * Math.PI * 2;
    ring.push([lon + dLon * Math.cos(angle), lat + dLat * Math.sin(angle)]);
  }
  ring.push(ring[0]);
  return ring;
}

export function geofenceFeature(fence: Geofence): GeoJSON.Feature<GeoJSON.Polygon, FenceProperties> {
  return {
    type: 'Feature',
    properties: {
      id: fence.id,
      label: fence.label,
      radius: fence.radius,
      lat: fence.lat,
      lon: fence.lon,
    },
    geometry: { type: 'Polygon', coordinates: [circlePolygon(fence.lat, fence.lon, fence.radius)] },
  };
}
