import type { Coordinates } from './types';

/** Default reference coordinate: Silom–Sathorn (BTS Sala Daeng area, Bangkok) */
export const DEFAULT_SILOM_COORDS: Coordinates = {
  lat: 13.7285,
  lng: 100.534,
};

/** Geographic bounding box covering Silom–Sathorn–Lumphini–Saint Louis */
export const MAP_BOUNDS = {
  minLat: 13.7155,
  maxLat: 13.736,
  minLng: 100.518,
  maxLng: 100.546,
} as const;

export const MAP_VIEWBOX = {
  width: 1000,
  height: 760,
} as const;

export interface ProjectedPoint {
  x: number;
  y: number;
}

/**
 * Projects a WGS84 lat/lng coordinate onto the 1000x760 Silom–Sathorn architectural SVG canvas.
 */
export function projectLatLng(lat: number, lng: number): ProjectedPoint {
  const xRatio =
    (lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng);
  const yRatio =
    (MAP_BOUNDS.maxLat - lat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat);

  return {
    x: Number((xRatio * MAP_VIEWBOX.width).toFixed(1)),
    y: Number((yRatio * MAP_VIEWBOX.height).toFixed(1)),
  };
}

/**
 * Clamps a projected point comfortably inside the map viewport when an outlying lot
 * sits slightly outside the Silom–Sathorn core bounding box.
 */
export function clampProjectedPoint(point: ProjectedPoint): ProjectedPoint {
  const marginX = 82;
  const topMarginY = 104;
  const bottomMarginY = 54;
  return {
    x: Math.min(MAP_VIEWBOX.width - marginX, Math.max(marginX, point.x)),
    y: Math.min(
      MAP_VIEWBOX.height - bottomMarginY,
      Math.max(topMarginY, point.y),
    ),
  };
}

export function buildSvgPath(coords: ReadonlyArray<[number, number]>): string {
  return coords
    .map(([lat, lng], index) => {
      const { x, y } = projectLatLng(lat, lng);
      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');
}

export function buildSvgPolygon(coords: ReadonlyArray<[number, number]>): string {
  return `${buildSvgPath(coords)} Z`;
}

export interface MapRoadSpec {
  id: string;
  label?: string;
  labelCoord?: [number, number];
  labelRotation?: number;
  tier: 'arterial' | 'secondary' | 'minor';
  coords: ReadonlyArray<[number, number]>;
}

export interface TransitStationSpec {
  id: string;
  system: 'BTS' | 'MRT';
  name: string;
  lat: number;
  lng: number;
}

export const SILOM_SATHORN_ROADS: ReadonlyArray<MapRoadSpec> = [
  {
    id: 'rama4',
    label: 'ถ.พระราม 4',
    labelCoord: [13.7297, 100.535],
    labelRotation: 27,
    tier: 'arterial',
    coords: [
      [13.7355, 100.525],
      [13.7328, 100.5292],
      [13.7292, 100.5364],
      [13.7255, 100.5448],
      [13.7244, 100.547],
    ],
  },
  {
    id: 'silom',
    label: 'ถ.สีลม',
    labelCoord: [13.7269, 100.5315],
    labelRotation: -26,
    tier: 'arterial',
    coords: [
      [13.7292, 100.5364],
      [13.7285, 100.5342],
      [13.7257, 100.5293],
      [13.7235, 100.5245],
      [13.7215, 100.5178],
    ],
  },
  {
    id: 'sathorn-north',
    label: 'ถ.สาทรเหนือ',
    labelCoord: [13.7243, 100.5345],
    labelRotation: -25,
    tier: 'arterial',
    coords: [
      [13.7263, 100.5435],
      [13.7247, 100.5378],
      [13.7227, 100.5295],
      [13.7218, 100.5258],
      [13.7195, 100.5185],
    ],
  },
  {
    id: 'sathorn-south',
    label: 'ถ.สาทรใต้',
    labelCoord: [13.7204, 100.5242],
    labelRotation: -25,
    tier: 'arterial',
    coords: [
      [13.7256, 100.5438],
      [13.724, 100.538],
      [13.722, 100.5297],
      [13.7211, 100.526],
      [13.7188, 100.5188],
    ],
  },
  {
    id: 'naradhiwas',
    label: 'ถ.นราธิวาสฯ',
    labelCoord: [13.7192, 100.5316],
    labelRotation: 68,
    tier: 'arterial',
    coords: [
      [13.7294, 100.5268],
      [13.7257, 100.5293],
      [13.7224, 100.5296],
      [13.7182, 100.5322],
      [13.715, 100.5342],
    ],
  },
  {
    id: 'surawong',
    label: 'ถ.สุรวงศ์',
    labelCoord: [13.7293, 100.5262],
    labelRotation: -24,
    tier: 'secondary',
    coords: [
      [13.7322, 100.5314],
      [13.7299, 100.5273],
      [13.7273, 100.5226],
      [13.7254, 100.5178],
    ],
  },
  {
    id: 'ratchadamri',
    tier: 'secondary',
    coords: [
      [13.7365, 100.5396],
      [13.7322, 100.5378],
      [13.7292, 100.5364],
    ],
  },
  {
    id: 'witthayu',
    tier: 'secondary',
    coords: [
      [13.7362, 100.5462],
      [13.7296, 100.545],
      [13.7256, 100.5438],
      [13.721, 100.5418],
    ],
  },
  {
    id: 'convent',
    label: 'ถ.คอนแวนต์',
    labelCoord: [13.7259, 100.5335],
    labelRotation: 65,
    tier: 'minor',
    coords: [
      [13.7277, 100.5326],
      [13.7239, 100.5346],
    ],
  },
  {
    id: 'saladaeng-soi',
    tier: 'minor',
    coords: [
      [13.7289, 100.5356],
      [13.7248, 100.5378],
    ],
  },
  {
    id: 'suanphlu',
    tier: 'minor',
    coords: [
      [13.7238, 100.5382],
      [13.7195, 100.5405],
      [13.7165, 100.542],
    ],
  },
  {
    id: 'saint-louis-soi',
    tier: 'minor',
    coords: [
      [13.7214, 100.5262],
      [13.7162, 100.5282],
    ],
  },
];

export const LUMPHINI_PARK_POLYGON: ReadonlyArray<[number, number]> = [
  [13.7358, 100.5396],
  [13.7358, 100.5458],
  [13.7263, 100.5446],
  [13.7295, 100.537],
  [13.7325, 100.5382],
];

export const LUMPHINI_LAKE_POLYGON: ReadonlyArray<[number, number]> = [
  [13.7336, 100.5406],
  [13.734, 100.5432],
  [13.7316, 100.5435],
  [13.7305, 100.5416],
  [13.7315, 100.5401],
];

export const SATHORN_CANAL_PATH: ReadonlyArray<[number, number]> = [
  [13.7259, 100.5436],
  [13.7243, 100.5379],
  [13.7223, 100.5296],
  [13.7214, 100.5259],
  [13.7191, 100.5186],
];

export const BTS_SILOM_TRACK: ReadonlyArray<[number, number]> = [
  [13.7365, 100.5396],
  [13.7294, 100.5364],
  [13.7285, 100.5342],
  [13.7257, 100.5293],
  [13.7238, 100.5295],
  [13.7223, 100.5295],
  [13.7219, 100.5267],
  [13.7192, 100.5192],
];

export const TRANSIT_STATIONS: ReadonlyArray<TransitStationSpec> = [
  {
    id: "bts-saladaeng",
    system: "BTS",
    name: "BTS ศาลาแดง",
    lat: 13.7285,
    lng: 100.5342,
  },
  {
    id: "mrt-silom",
    system: "MRT",
    name: "MRT สีลม",
    lat: 13.7294,
    lng: 100.5364,
  },
  {
    id: "mrt-samyan",
    system: "MRT",
    name: "MRT สามย่าน",
    lat: 13.7328,
    lng: 100.529,
  },
  {
    id: "bts-chongnonsi",
    system: "BTS",
    name: "BTS ช่องนนทรี",
    lat: 13.7238,
    lng: 100.5295,
  },
  {
    id: "bts-saintlouis",
    system: "BTS",
    name: "BTS เซนต์หลุยส์",
    lat: 13.7219,
    lng: 100.5267,
  },
];

/**
 * Computes Haversine distance in meters between two WGS84 points.
 */
export function haversineDistanceMeters(
  a: Coordinates,
  b: Coordinates,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

/**
 * Separates overlapping map pins slightly so tightly clustered buildings
 * (e.g., Silom Park Tower & Silom Complex) remain individually clickable.
 */
export function computeSeparatedPinPositions<
  T extends { id: string; lat: number; lng: number },
>(lots: ReadonlyArray<T>, zoom: number): Map<string, { anchor: ProjectedPoint; display: ProjectedPoint }> {
  const result = new Map<
    string,
    { anchor: ProjectedPoint; display: ProjectedPoint }
  >();

  const entries = lots.map((lot) => {
    const anchor = clampProjectedPoint(projectLatLng(lot.lat, lot.lng));
    return {
      id: lot.id,
      anchor,
      display: { ...anchor },
    };
  });

  const minDx = 128 / Math.max(zoom, 0.85);
  const minDy = 46 / Math.max(zoom, 0.85);

  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i];
        const b = entries[j];
        const dx = b.display.x - a.display.x;
        const dy = b.display.y - a.display.y;

        if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
          const pushX = dx === 0 ? 18 : Math.sign(dx) * ((minDx - Math.abs(dx)) / 2 + 4);
          const pushY = dy === 0 ? 14 : Math.sign(dy) * ((minDy - Math.abs(dy)) / 2 + 4);
          a.display.x = Math.min(MAP_VIEWBOX.width - 82, Math.max(82, a.display.x - pushX * 0.55));
          b.display.x = Math.min(MAP_VIEWBOX.width - 82, Math.max(82, b.display.x + pushX * 0.55));
          a.display.y = Math.min(MAP_VIEWBOX.height - 54, Math.max(104, a.display.y - pushY * 0.55));
          b.display.y = Math.min(MAP_VIEWBOX.height - 54, Math.max(104, b.display.y + pushY * 0.55));
        }
      }
    }
  }

  for (const entry of entries) {
    result.set(entry.id, { anchor: entry.anchor, display: entry.display });
  }

  return result;
}
