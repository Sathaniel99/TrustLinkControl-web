export type Rgb = [number, number, number];

export interface AtlasHub {
  label: string;
  lat: number;
  lon: number;
}

export interface AtlasPalette {
  bg: Rgb;
  oceanCenter: Rgb;
  oceanEdge: Rgb;
  rim: Rgb;
  graticule: Rgb;
  landDim: Rgb;
  landBright: Rgb;
  arcBase: Rgb;
  accent: Rgb;
  spark: Rgb;
  isDark: boolean;
}

interface LandDot {
  x: number;
  y: number;
  z: number;
}

interface ArcRoute {
  fromIdx: number;
  toIdx: number;
  from: [number, number, number];
  to: [number, number, number];
  peak: number;
  phase: number;
  speed: number;
}

const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const rgba = (c: Rgb, a = 1) =>
  `rgba(${Math.round(clamp(c[0], 0, 1) * 255)},${Math.round(clamp(c[1], 0, 1) * 255)},${Math.round(clamp(c[2], 0, 1) * 255)},${clamp(a, 0, 1).toFixed(3)})`;

// Compact continent outlines [lon, lat, ...]
const LAND: number[][] = [
  [-166,68.9,-156.5,71.3,-141,69.7,-135,69.3,-125,70,-115,68.6,-108,68.3,-98,68,-94,71.5,-90,69,-86,68,-82,66.5,-87,64,-94,61,-93,58.8,-88,56.5,-82,55,-80,51.5,-79,54.5,-77,60,-78,62.5,-73,62,-69,60,-65,60.3,-61,56,-57,52.5,-56,51.5,-60,50,-66,50,-64.5,48.8,-65,47,-61,45.5,-66,43.8,-70,43.5,-70,41.7,-74,40.5,-75.5,38.5,-76,37,-75.5,35.2,-78,33.8,-81,31.5,-80.5,28.5,-80,25.5,-81.5,25.5,-82.5,27.5,-83,29.5,-85,29.7,-89,30.2,-89.5,29.2,-94,29.6,-97,27.5,-97.5,25,-97.8,22,-97,20,-95,18.6,-92,18.5,-91,19.5,-90.5,21,-87,21.5,-87.5,18,-88.3,16,-84,15.8,-83.3,12,-82.5,9.5,-79.5,9.5,-77.5,8.5,-78,7.5,-80,7.4,-82,8.2,-85.8,10,-87.5,13,-90,13.8,-92.3,14.5,-94.5,16,-96.5,15.7,-99.5,16.8,-103,18.3,-105.5,20.5,-105.2,22,-106.5,23.5,-109,25.5,-112,28.8,-114.7,31.6,-112.8,28,-110.5,24.2,-109.5,23,-112,24.8,-114,27.5,-115,30,-117,32.5,-118.5,34,-120.6,34.6,-122.5,37.7,-124,40.4,-124.3,43,-124,46.2,-124.7,48.4,-123,49,-127,50.5,-130,54.5,-133,57,-137,58.5,-140,59.8,-146,60.8,-151.5,59.2,-154,57.5,-158,56,-162,54.8,-164.5,54.4,-161,58.6,-162,59.9,-165,60.8,-164.5,63,-161,64.5,-165.5,64.6,-168,65.6],
  [-62,67,-65,63.5,-72,63,-78,64.5,-80,67,-84,69.5,-88,71,-86,73.5,-78,73.5,-72,72,-67,69.5],
  [-72,78,-66,76,-58,75.5,-55,72,-52,69.5,-54,67,-51,64,-48,61,-44,60,-42,60.5,-40,64,-37,65.5,-30,68.2,-22,70.2,-22,73,-18,75.5,-18,78],
  [-24,65.5,-22,66.4,-15,66.5,-13.5,65,-18,63.4,-22.5,63.8],
  [-77.5,8.5,-75.5,10.6,-72,12.4,-71.5,10.7,-68,10.6,-64,10.7,-61,10.5,-60,8.5,-57.5,6.3,-53,5.6,-51,4,-50,1.8,-50,0,-48,-1,-44,-2.5,-40,-2.8,-37,-4.8,-35,-5.5,-34.8,-7.5,-35.5,-9.5,-37.5,-12,-39,-14,-39,-17.5,-40,-20,-41,-22,-43.2,-23,-45.5,-23.8,-48.5,-26,-48.6,-28.5,-50.5,-30.8,-52.5,-33.2,-53.5,-34.5,-56,-34.9,-57.5,-36.3,-57.5,-38.2,-62,-39,-62.3,-40.8,-65,-41,-64.3,-42.7,-65.5,-45,-67.5,-46.5,-66,-48,-68,-50.2,-69,-52,-68.5,-53.5,-66.5,-55,-70,-55.3,-74,-52.5,-75.5,-50,-74.8,-47,-74,-44,-73.5,-41.8,-73.7,-37,-71.6,-33,-71.5,-30,-71.3,-27,-70.4,-23.5,-70.2,-18.5,-75.5,-15,-77,-12,-79.5,-7,-81.3,-5,-80.3,-3.4,-80,-1,-80.5,1,-78.8,1.8,-77.5,4,-77.4,6.5],
  [-6,35.8,-1,35.2,2,36.7,10,37.2,11,35.5,10,34,11.5,33,15,32.4,19,30.3,20,32,24,32.6,29,31,32.3,31.3,32.5,29.9,33.5,27.5,35.5,24,37.3,21,38.5,18,39.5,15.5,41.5,13.5,43.3,12.5,45,10.4,48,11.2,51.3,11.8,51,10.4,49,6,47.5,4,45,1.8,42,-1,40.2,-3,39.3,-6.5,39.5,-8.5,40.5,-10.5,40.6,-14.5,39,-16.5,36,-19,35.3,-22,35.5,-24,32.9,-26,32.5,-28.5,31,-30,28.5,-32.5,25.6,-34,22,-34.2,20,-34.8,18.4,-34.2,18,-32.5,17.2,-29,15.5,-26.5,14.5,-23,13,-20.5,11.8,-17.3,12,-14,13.5,-11,13,-8.8,12.3,-6,11.5,-4,9.5,-1.5,9.4,1,9.8,3.5,8.5,4.6,6,4.3,4.5,6.4,2,6.3,-1,5.1,-3,5,-5,5.1,-7.5,4.4,-10,6,-12.5,7.6,-13.3,9.2,-15,11,-16.7,12.5,-17.5,14.7,-16.5,16.5,-16.2,19.5,-17,21,-15,24,-13.5,27.5,-10,29.5,-9.7,32,-7,33.8],
  [49.3,-12,50.5,-15.5,49.5,-18,48,-22,47,-25,45,-25.4,43.6,-23,44,-20,44.3,-17,46.5,-15.8,48,-13.5],
  [-9,43,-8.9,38.7,-8.9,37,-6,36.7,-5.5,36,-2,36.7,0,38.8,0.5,40.5,3.2,41.9,3,43.3,6,43.1,7.5,43.8,9,44.4,10.3,42.9,12.3,41.7,15.6,40,15.7,37.9,17,39,18.5,40.1,16.2,41.5,14,42.6,12.4,44.5,12.4,45.5,13.7,45.6,16.5,43.5,18.5,42.4,19.5,41.8,19.3,40.3,21,38.4,21.6,37,22.5,36.4,23.1,37.8,24,38.2,22.8,40.5,26,40.8,26.2,39.5,27,38,28.3,36.8,30.5,36.3,32.8,36.1,36,36.6,35.9,34.7,35.5,33.8,34.9,32.5,34.3,31.3,34.9,29.5,35.5,27.6,37,25,39,21.5,40.5,19.5,42.5,16.5,43.4,12.7,45,12.8,48.6,14,52,15.6,55.5,17.8,57.5,18.9,58.8,20.5,59.8,22.5,58.5,23.7,56.4,26.2,56,24.8,54.5,24.3,51.5,24.5,50.2,26.5,48.8,28,48,29.9,50,30.2,51.5,27.9,54,26.7,56.3,27.1,57.5,25.7,61.5,25.1,66.5,25.4,68.5,23.5,69,22.3,70.5,20.8,72.6,21.5,72.8,19,73.5,16,74.5,13.5,75.8,11,76.5,9,77.5,8.1,78.3,9,79.8,10.3,80.2,13,80.3,15.5,82,17,84.5,19.2,86.5,20,87,21.5,89,21.8,90.5,22.5,91.8,22.3,92.3,20.7,94.3,18.5,94.5,16.3,95.5,15.8,97.5,16.5,97.8,14.5,98.5,12,98.7,9.8,98.3,8.2,100.3,6,100.5,4,101.4,2.8,103.5,1.3,104.2,1.5,103.4,4,102.2,6.2,100.5,7.5,100,9.5,99.2,10.5,100,13.5,101,12.7,102.5,12,103,10.8,104.6,10.4,105,8.6,106.7,10.4,109.2,11.5,109.3,13.5,108.8,15.5,106.5,17.5,105.7,18.8,106.5,20.3,108,21.5,110,21,111,21.5,113.5,22.2,116.5,23,118.5,24.5,119.5,26,120.5,28,122,30,121.8,31.3,120.5,33.5,119.2,34.8,120.3,36,122.5,37,119,37.3,117.7,38.8,119.5,39.9,121.5,40.8,122.2,39.5,124.3,39.9,125.3,37.7,126.6,37.4,126.3,35,127.5,34.7,129.3,35.3,129.5,36.9,128.5,38.6,127.5,39.8,129.7,41,130.6,42.4,132,43.2,135,43.6,138,46.5,140.4,48.5,141,52,140.5,53.5,137.5,54,135.2,54.7,137,56.5,141,59,143,59.3,148,59.4,152,59,155,59.4,156.7,61.6,156.5,57,156.7,51,158.6,53,160,54.5,162.5,56.2,163.3,58,164.5,59.8,170,60,173.5,61.7,177.5,62.5,180,65,180,68.8,176,69.8,170,70,161,69.6,155,71,150,71.5,142,72.7,134,71.5,128,72.7,120,73,113,73.7,107,76.8,100,77.8,96,76.1,88,75.3,82,73.5,80,72.2,76,72.5,72,72.8,69,72.8,68,68.5,66,69.4,60,68.8,55,68.4,50,67.8,44,68.4,40,67.8,33,69.4,28.5,70.9,23,70.5,18,69.6,15,68.3,12.5,66,10.5,64,7.5,63,5,61.5,5.2,59.3,6,58.1,8,58,10.5,59.5,11.2,58.4,12.5,56.3,12.8,55.4,14.3,55.6,16.2,56.6,16.6,57.9,18.3,59.3,17.5,61,17.5,62.5,21,64.2,22.3,65.7,25.3,65.2,25,64,21.5,62,21.4,60.6,23,59.9,25,60.2,28.5,60.5,30,59.9,28,59.4,24,59.4,23.4,58.3,24.3,57.2,21.6,57.4,21,56,21.2,55.2,20,54.5,18.6,54.4,16,54.3,14.2,53.9,12,54.2,10.6,57.7,8.2,56.6,8.6,55.5,9,54.5,8.6,54,7,53.6,4.8,53,4.2,52,3.3,51.4,1.6,50.9,0.1,49.6,-1.6,49.7,-1.5,48.6,-4.7,48.4,-2.2,47.3,-1.3,44.5,-1.7,43.4,-4,43.4,-8,43.7],
  [-5.7,50.1,-3.5,50.3,1.3,51.1,1.7,52.6,0.3,53.5,-0.2,54.3,-1.5,55.6,-2.1,57.1,-1.8,57.6,-3.2,58.6,-5,58.6,-6,57.5,-5.6,56.3,-5,55,-3,54.9,-3.4,54.4,-3,53.4,-4.5,53.3,-4.2,52.2,-5.2,51.8,-3.3,51.4,-4.2,51.2],
  [129.6,33.2,130.3,31.2,131.4,31.4,132,33.4,134.2,33.2,135.5,33.5,136.8,34.3,138.8,34.6,140.9,35.7,140.6,36.9,141,38.3,142,39.6,141.4,41.4,140,40.7,139.7,39,138.5,37.8,136.8,37.1,136,35.8,133.3,35.6,131.5,34.5,130.9,33.9],
  [95.3,5.6,97.5,5.2,100.4,2.2,103.8,-1,106,-3.2,105.9,-5.8,104.5,-5.9,102.3,-4,100.4,-1,98.7,1.7,96.4,3.8],
  [109,1.5,109.6,-1,110.2,-3,114.5,-3.9,116.3,-3.5,116.5,-1.5,117.5,0.8,118.5,1,119,5,117.7,6.5,116.5,6.9,115.4,5,113.8,4.3,111.5,2.6,109.6,2],
  [113.2,-22,114.1,-21.8,116.7,-20.6,121,-19.5,122.2,-17.5,123.5,-16.4,125,-14.5,127,-13.8,129.5,-14.9,130.2,-13,131,-12.2,132.7,-11.4,136.5,-12,136,-13.5,135.5,-14.8,137.5,-16.2,139.5,-17.5,140.8,-17.4,141.6,-15,141.6,-12.6,142.5,-10.7,143.5,-14,145.3,-15,146,-18.3,149,-20.5,150.8,-22.5,153.2,-25.5,153.6,-28.2,152.9,-31.5,151.2,-33.9,150,-37.5,147.8,-37.9,146.2,-39,144.8,-38.1,143,-38.8,140.5,-38,138,-35.6,137.7,-33,135.6,-34.8,134,-32.7,131.5,-31.5,128,-32.2,124,-33.8,121.8,-33.8,118,-35,115.1,-34.3,115.7,-31.7,114.9,-29,113.4,-26.3,114,-24.5,113.4,-23.5],

  // Cuba · isla principal
  [-84.95,21.87,-84.5,22.3,-83.8,22.65,-83.0,22.9,-82.3,23.05,-81.6,23.15,-80.9,23.12,-80.3,22.95,-79.7,22.65,-79.1,22.4,-78.5,22.2,-77.9,21.95,-77.3,21.65,-76.8,21.35,-76.3,21.05,-75.8,20.75,-75.3,20.55,-74.8,20.35,-74.4,20.25,-74.13,20.25,-74.3,20.1,-74.8,20.0,-75.4,19.95,-76.0,19.92,-76.6,19.9,-77.2,19.88,-77.7,19.92,-78.2,20.0,-78.7,20.1,-79.2,20.3,-79.7,20.55,-80.2,20.8,-80.7,21.05,-81.2,21.3,-81.7,21.55,-82.2,21.75,-82.7,21.9,-83.2,22.0,-83.7,22.0,-84.2,21.95,-84.6,21.9],

  // Isla de la Juventud (al sur de Cuba)
  [-83.0,21.65,-82.85,21.6,-82.6,21.6,-82.4,21.65,-82.35,21.8,-82.5,21.95,-82.7,22.0,-82.9,21.95,-83.05,21.85],
];

const WATER: number[][] = [
  [27.5,42.5,28,44,30,45.5,33.5,46,36.5,45.4,38,47,41.5,41.6,39,41,35,42,31,41.2,29,41.2],
  [49,46.5,53,46.8,53.5,44,53,41,54,38,51,36.8,49,37.6,49.5,40.5,47.5,42.5,47,44.5],
];

function pointInPoly(poly: number[], lon: number, lat: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const xi = poly[i];
    const yi = poly[i + 1];
    const xj = poly[j];
    const yj = poly[j + 1];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

function isLand(lon: number, lat: number): boolean {
  let hit = false;
  for (let i = 0; i < LAND.length; i++) {
    if (pointInPoly(LAND[i], lon, lat)) {
      hit = true;
      break;
    }
  }
  if (!hit) return false;
  for (let i = 0; i < WATER.length; i++) {
    if (pointInPoly(WATER[i], lon, lat)) return false;
  }
  return true;
}

function latLonToVec(lat: number, lon: number): [number, number, number] {
  const phi = (90 - lat) * DEG;
  const theta = (lon + 180) * DEG;
  const sinPhi = Math.sin(phi);
  return [-sinPhi * Math.cos(theta), Math.cos(phi), sinPhi * Math.sin(theta)];
}

// Precompute ~6,500 uniform Fibonacci-sphere landmass points once per module load
let cachedLandDots: LandDot[] | null = null;
function getLandDots(): LandDot[] {
  if (cachedLandDots) return cachedLandDots;
  const total = 22000;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const dots: LandDot[] = [];
  for (let i = 0; i < total; i++) {
    const y = 1 - (i / (total - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const lat = Math.asin(y) / DEG;
    const lon = Math.atan2(z, -x) / DEG - 180;
    const normLon = ((lon + 540) % 360) - 180;
    if (lat > -58 && lat < 79 && isLand(normLon, lat)) {
      dots.push({ x, y, z });
    }
  }

  // Caribbean density boost · refuerza Cuba, La Española, Jamaica, Puerto Rico y el arco antillano
  // sin subir la densidad global (solo ~900 puntos extra).
  const caribbeanDots = 900;
  for (let i = 0; i < caribbeanDots; i++) {
    const y = 1 - (i / (caribbeanDots - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const lat = Math.asin(y) / DEG;
    const lon = Math.atan2(z, -x) / DEG - 180;
    const normLon = ((lon + 540) % 360) - 180;
    if (normLon < -86 && normLon > -73 && lat > 19 && lat < 24 && isLand(normLon, lat)) {
      dots.push({ x, y, z });
    }
  }

  cachedLandDots = dots;
  return dots;
}

export function readAtlasRgb(css: string, fallback: Rgb): Rgb {
  if (typeof document === "undefined" || !css) return fallback;
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d");
  if (!ctx) return fallback;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

export function buildAtlasPalette(bg: Rgb, fg: Rgb, accent: Rgb, forceNight: boolean): AtlasPalette {
  const lum = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
  const isDark = forceNight || lum < 0.42;
  if (isDark) {
    return {
      bg,
      oceanCenter: mixRgb(bg, accent, 0.11),
      oceanEdge: mixRgb(bg, accent, 0.25),
      rim: mixRgb(accent, [0.88, 0.99, 0.94], 0.48),
      graticule: mixRgb(bg, accent, 0.22),
      landDim: mixRgb(bg, mixRgb(fg, accent, 0.44), 0.34),
      landBright: mixRgb(fg, accent, 0.22),
      arcBase: mixRgb(accent, [0.85, 0.97, 0.92], 0.24),
      accent,
      spark: mixRgb(accent, [0.97, 1.0, 0.98], 0.76),
      isDark: true,
    };
  }
  return {
    bg,
    oceanCenter: mixRgb(bg, accent, 0.08),
    oceanEdge: mixRgb(bg, mixRgb(fg, accent, 0.52), 0.16),
    rim: mixRgb(accent, fg, 0.18),
    graticule: mixRgb(bg, fg, 0.14),
    landDim: mixRgb(bg, mixRgb(fg, accent, 0.44), 0.34),
    landBright: mixRgb(fg, accent, 0.34),
    arcBase: accent,
    accent,
    spark: mixRgb(accent, [0.97, 1.0, 0.98], 0.56),
    isDark: false,
  };
}

export class AtlasEngine {
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private palette: AtlasPalette;
  private dots: LandDot[];
  private hubs: { label: string; lat: number; vec: [number, number, number] }[] = [];
  private routes: ArcRoute[] = [];
  private fontFamily = "ui-monospace, SFMono-Regular, Menlo, monospace";

  // 3D rotation, drag inertia & smooth spring focus-to-hub orbit
  private yaw = -1.2;
  private pitch = -0.18;
  private pitchVel = 0;
  private yawVel = 0.075;
  private dragging = false;
  private dragLastX = 0;
  private dragLastY = 0;
  private focusedHub: number | null = null;
  private targetYaw: number | null = null;
  private targetPitch: number | null = null;
  private focusHold = 0;

  private revealStart = -1;
  private elapsed = 0;

  constructor(palette: AtlasPalette, hubs: AtlasHub[]) {
    this.palette = palette;
    this.dots = getLandDots();
    this.setHubs(hubs);
  }

  setPalette(palette: AtlasPalette) {
    this.palette = palette;
  }

  setFont(font: string) {
    this.fontFamily = font;
  }

  setHubs(hubs: AtlasHub[]) {
    this.hubs = hubs.map((h) => ({ label: h.label, lat: h.lat, vec: latLonToVec(h.lat, h.lon) }));
    const routes: ArcRoute[] = [];
    const tryAdd = (fromIdx: number, toIdx: number, phase: number, speed: number) => {
      const a = this.hubs[fromIdx].vec;
      const b = this.hubs[toIdx].vec;
      const dot = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1);
      // Skip near-antipodal pairs so arcs stay tight, clean orbital curves
      if (dot < -0.35 || dot > 0.992) return;
      const ang = Math.acos(dot);
      const peak = clamp(ang * 0.085, 0.06, 0.16);
      routes.push({ fromIdx, toIdx, from: a, to: b, peak, phase, speed });
    };
    for (let i = 0; i < this.hubs.length; i++) {
      const j = (i + 1) % this.hubs.length;
      const k = (i + 2) % this.hubs.length;
      tryAdd(i, j, (i * 0.27) % 1, 0.16 + (i % 3) * 0.03);
      if (this.hubs.length >= 4 && i % 2 === 0) tryAdd(i, k, (i * 0.41 + 0.35) % 1, 0.13 + (i % 2) * 0.04);
    }
    this.routes = routes;
  }

  focusHub(index: number | null, immediate = false) {
    if (index === null || index < 0 || index >= this.hubs.length) {
      this.focusedHub = null;
      this.targetYaw = null;
      this.targetPitch = null;
      this.focusHold = 0;
      return;
    }
    this.focusedHub = index;
    const hub = this.hubs[index];
    const [x, , z] = hub.vec;
    const desiredYaw = Math.atan2(-x, z);
    const desiredPitch = clamp((hub.lat - 51) * DEG, -0.88, 0.12);
    let diff = ((desiredYaw - this.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    if (immediate) {
      this.yaw = desiredYaw;
      this.pitch = desiredPitch;
      this.targetYaw = null;
      this.targetPitch = null;
      this.yawVel = 0;
      this.pitchVel = 0;
      this.focusHold = 0;
    } else {
      this.targetYaw = this.yaw + diff;
      this.targetPitch = desiredPitch;
      this.focusHold = 4.2;
    }
  }

  resize(cssW: number, cssH: number, dpr: number) {
    this.cssW = cssW;
    this.cssH = cssH;
    this.dpr = dpr;
  }

  startReveal(nowSec: number) {
    if (this.revealStart < 0) this.revealStart = nowSec;
  }

  setRevealedImmediate() {
    this.revealStart = 0;
    this.elapsed = 12;
  }

  onDragStart(cssX: number, cssY: number) {
    this.dragging = true;
    this.dragLastX = cssX;
    this.dragLastY = cssY;
    this.yawVel = 0;
    this.pitchVel = 0;
    this.targetYaw = null;
    this.targetPitch = null;
    this.focusHold = 0;
  }

  onDragMove(cssX: number, cssY: number) {
    if (!this.dragging) return;
    const dx = cssX - this.dragLastX;
    const dy = cssY - this.dragLastY;
    this.dragLastX = cssX;
    this.dragLastY = cssY;

    // Horizontal (yaw): rotación infinita, sin clamp
    const deltaYaw = dx * 0.0052;
    this.yaw += deltaYaw;
    this.yawVel = clamp(deltaYaw * 42, -1.8, 1.8);

    // Vertical (pitch): clamp para no volcar el globo sobre los polos
    const nextPitch = clamp(this.pitch + dy * 0.0052, -1.2, 1.2);
    const deltaPitch = nextPitch - this.pitch;
    this.pitchVel = clamp(deltaPitch * 42, -1.8, 1.8);
    this.pitch = nextPitch;
  }

  onDragEnd() {
    this.dragging = false;
  }

  nudgeSpin(dir: number) {
    if (this.focusHold > 0) return;
    this.yawVel = clamp(this.yawVel + dir * 0.22, -0.9, 0.9);
  }

  step(dt: number, nowSec: number, reduced: boolean) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    if (reduced) {
      this.elapsed = 12;
      return;
    }
    if (this.revealStart < 0) return;
    this.elapsed = Math.max(0, nowSec - this.revealStart);

    if (!this.dragging) {
      if (this.targetYaw !== null && this.focusHold > 0) {
        this.focusHold -= safeDt;
        const errY = this.targetYaw - this.yaw;
        this.yawVel += (errY * 12 - this.yawVel * 6.0) * safeDt;
        this.yaw += this.yawVel * safeDt;
        if (this.targetPitch !== null) {
          const errP = this.targetPitch - this.pitch;
          this.pitchVel += (errP * 11 - this.pitchVel * 5.8) * safeDt;
          this.pitch += this.pitchVel * safeDt;
        }
        if (this.focusHold <= 0) {
          this.targetYaw = null;
          this.targetPitch = null;
        }
      } else {
        this.yaw += this.yawVel * safeDt;
        const baseDrift = 0.075;
        this.yawVel += (baseDrift - this.yawVel) * Math.min(1, safeDt * 1.9);
        const basePitch = -0.18;
        // Inercia vertical: deja "costear" el pitch tras soltar, luego el muelle lo devuelve a basePitch
        this.pitch += this.pitchVel * safeDt;
        this.pitch += (basePitch - this.pitch) * Math.min(1, safeDt * 1.6);
        this.pitchVel *= Math.max(0, 1 - safeDt * 4);
        this.pitch = clamp(this.pitch, -1.2, 1.2);
      }
    }
  }

  private project(x: number, y: number, z: number, cosY: number, sinY: number, cosP: number, sinP: number, cx: number, cy: number, R: number) {
    const x1 = x * cosY + z * sinY;
    const z1 = -x * sinY + z * cosY;
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    return { sx: cx + x1 * R, sy: cy - y2 * R, z: z2 };
  }

  draw(ctx: CanvasRenderingContext2D, reduced: boolean) {
    const { cssW, cssH, dpr, palette, elapsed } = this;
    if (cssW <= 0 || cssH <= 0) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = rgba(palette.bg, 1);
    ctx.fillRect(0, 0, cssW, cssH);

    const reveal = reduced ? 1 : 1 - Math.pow(1 - clamp(elapsed / 1.15, 0, 1), 3);

    // Massive arching hemisphere filling the lower bay edge-to-edge
    const R = Math.max(cssW * 0.56, cssH * 1.45);
    const cx = cssW * 0.5;
    const riseOffset = (1 - reveal) * 58;
    const cy = cssH * 0.14 + R + riseOffset;

    // 1. A thin atmosphere at the limb: a few pixels of light, never a halo.
    const glowGrad = ctx.createRadialGradient(cx, cy, R * 0.995, cx, cy, R * 1.025);
    glowGrad.addColorStop(0, rgba(palette.rim, (palette.isDark ? 0.22 : 0.14) * reveal));
    glowGrad.addColorStop(1, rgba(palette.bg, 0));
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // 2. Sphere body with deep oceanic gradient + crisp rim stroke
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    const bodyGrad = ctx.createRadialGradient(cx, cy - R * 0.72, R * 0.08, cx, cy, R);
    bodyGrad.addColorStop(0, rgba(palette.oceanEdge, 1));
    bodyGrad.addColorStop(0.58, rgba(palette.oceanCenter, 1));
    bodyGrad.addColorStop(1, rgba(palette.bg, 1));
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.strokeStyle = rgba(palette.rim, (palette.isDark ? 0.58 : 0.48) * reveal);
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.clip();

    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);

    // 3. Faint latitude graticule parallels
    ctx.strokeStyle = rgba(palette.graticule, palette.isDark ? 0.30 : 0.42);
    ctx.lineWidth = 0.75;
    for (let lat = -30; lat <= 60; lat += 30) {
      ctx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const [vx, vy, vz] = latLonToVec(lat, lon);
        const pt = this.project(vx, vy, vz, cosY, sinY, cosP, sinP, cx, cy, R);
        if (pt.z > 0 && pt.sy <= cssH + 8) {
          if (!started) {
            ctx.moveTo(pt.sx, pt.sy);
            started = true;
          } else {
            ctx.lineTo(pt.sx, pt.sy);
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    }

    // 4. High-density 3D Continent Dots (2 depth-shaded batches)
    const dimBatch = new Path2D();
    const brightBatch = new Path2D();
    const dotBase = cssW < 520 ? 1.0 : 1.26;

    for (let i = 0; i < this.dots.length; i++) {
      const d = this.dots[i];
      const pt = this.project(d.x, d.y, d.z, cosY, sinY, cosP, sinP, cx, cy, R);
      if (pt.z <= 0.03 || pt.sy > cssH + 6 || pt.sx < -6 || pt.sx > cssW + 6) continue;
      const rad = dotBase * (0.58 + 0.52 * pt.z);
      if (pt.z > 0.42) {
        brightBatch.moveTo(pt.sx + rad, pt.sy);
        brightBatch.arc(pt.sx, pt.sy, rad, 0, Math.PI * 2);
      } else {
        dimBatch.moveTo(pt.sx + rad, pt.sy);
        dimBatch.arc(pt.sx, pt.sy, rad, 0, Math.PI * 2);
      }
    }

    ctx.fillStyle = rgba(palette.landDim, (palette.isDark ? 0.72 : 0.65) * reveal);
    ctx.fill(dimBatch);
    ctx.fillStyle = rgba(palette.landBright, (palette.isDark ? 0.9 : 0.86) * reveal);
    ctx.fill(brightBatch);

    ctx.restore();

    // 5. Elevated 3D Great-Circle Network Arcs (true SLERP) + Traveling Pulses
    const arcAlpha = clamp((reveal - 0.25) / 0.75, 0, 1);
    if (arcAlpha > 0.02) {
      for (let rIdx = 0; rIdx < this.routes.length; rIdx++) {
        const rt = this.routes[rIdx];
        const isHighlighted = this.focusedHub !== null && (rt.fromIdx === this.focusedHub || rt.toIdx === this.focusedHub);
        const steps = 30;
        const pts: { sx: number; sy: number; z: number }[] = [];
        const dot = clamp(rt.from[0] * rt.to[0] + rt.from[1] * rt.to[1] + rt.from[2] * rt.to[2], -0.999, 0.999);
        const omega = Math.acos(dot);
        const sinOmega = Math.max(1e-4, Math.sin(omega));

        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const w0 = Math.sin((1 - t) * omega) / sinOmega;
          const w1 = Math.sin(t * omega) / sinOmega;
          const lift = 1 + Math.sin(t * Math.PI) * rt.peak;
          const vx = (rt.from[0] * w0 + rt.to[0] * w1) * lift;
          const vy = (rt.from[1] * w0 + rt.to[1] * w1) * lift;
          const vz = (rt.from[2] * w0 + rt.to[2] * w1) * lift;
          pts.push(this.project(vx, vy, vz, cosY, sinY, cosP, sinP, cx, cy, R));
        }

        ctx.beginPath();
        let drawing = false;
        for (let k = 0; k <= steps; k++) {
          const pt = pts[k];
          if (pt.z > 0.06 && pt.sy < cssH + 10) {
            if (!drawing) {
              ctx.moveTo(pt.sx, pt.sy);
              drawing = true;
            } else {
              ctx.lineTo(pt.sx, pt.sy);
            }
          } else {
            drawing = false;
          }
        }
        ctx.strokeStyle = rgba(
          palette.arcBase,
          (isHighlighted ? 0.62 : palette.isDark ? 0.28 : 0.34) * arcAlpha,
        );
        ctx.lineWidth = isHighlighted ? 1.35 : 1;
        ctx.stroke();

        // Luminous traveling data comet along the arc
        const head = reduced ? 0.55 : (rt.phase + elapsed * rt.speed) % 1;
        const tailLen = isHighlighted ? 0.34 : 0.26;
        for (let k = 0; k < steps; k++) {
          const segT = k / steps;
          const dist = head - segT;
          if (dist < 0 || dist > tailLen) continue;
          const p0 = pts[k];
          const p1 = pts[k + 1];
          if (p0.z <= 0.06 || p1.z <= 0.06) continue;
          const zFade = clamp((Math.min(p0.z, p1.z) - 0.06) / 0.16, 0, 1);
          const glow = Math.pow(1 - dist / tailLen, 1.5) * zFade;
          ctx.strokeStyle = rgba(mixRgb(palette.accent, palette.spark, glow * 0.75), glow * (isHighlighted ? 1 : 0.92) * arcAlpha);
          ctx.lineWidth = (isHighlighted ? 1.5 : 1.2) + glow * 1.4;
          ctx.beginPath();
          ctx.moveTo(p0.sx, p0.sy);
          ctx.lineTo(p1.sx, p1.sy);
          ctx.stroke();
        }
      }
    }

    // 6. Global Hub Beacons on the Front Hemisphere
    if (arcAlpha > 0.02) {
      ctx.font = `500 10px ${this.fontFamily}`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let i = 0; i < this.hubs.length; i++) {
        const h = this.hubs[i];
        const pt = this.project(h.vec[0], h.vec[1], h.vec[2], cosY, sinY, cosP, sinP, cx, cy, R);
        if (pt.z < 0.16 || pt.sy > cssH - 12 || pt.sx < 14 || pt.sx > cssW - 44) continue;

        const isFocused = this.focusedHub === i;
        const vis = clamp((pt.z - 0.16) / 0.35, 0, 1) * arcAlpha;
        const pulse = reduced ? 0.45 : Math.sin(elapsed * 2.4 + i * 1.7) * 0.5 + 0.5;

        ctx.strokeStyle = rgba(palette.accent, (isFocused ? 0.85 : 0.3 + 0.45 * pulse) * vis);
        ctx.lineWidth = isFocused ? 1.4 : 1;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, (isFocused ? 6.5 : 4.5) + pulse * 3.5, 0, Math.PI * 2);
        ctx.stroke();

        if (isFocused) {
          ctx.strokeStyle = rgba(palette.spark, (0.35 + 0.35 * (1 - pulse)) * vis);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, 12 + pulse * 4.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = rgba(palette.spark, 0.96 * vis);
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, isFocused ? 3.0 : 2.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgba(isFocused ? palette.spark : palette.landBright, (isFocused ? 0.98 : 0.84) * vis);
        ctx.fillText(h.label, pt.sx + (isFocused ? 10 : 8), pt.sy);
      }
    }

    // The small print lies over the foot of the globe: let it sink into the plate there.
    const foot = Math.min(72, cssH * 0.2);
    const sink = ctx.createLinearGradient(0, cssH - foot, 0, cssH);
    sink.addColorStop(0, rgba(palette.bg, 0));
    sink.addColorStop(0.6, rgba(palette.bg, 0.8));
    sink.addColorStop(1, rgba(palette.bg, 0.92));
    ctx.fillStyle = sink;
    ctx.fillRect(0, cssH - foot, cssW, foot);

    ctx.restore();
  }
}