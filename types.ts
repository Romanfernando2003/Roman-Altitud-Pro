
export interface NavData {
  altitude: number | null;
  altitudeAccuracy: number | null;
  latitude: number | null;
  longitude: number | null;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

export interface PressureData {
  pressure: number | null; // in hPa
}

export interface AltitudeHistoryEntry {
  time: string;
  alt: number;
}

export interface AIAnalysis {
  terrainType: string;
  oxygenLevel: string;
  recommendations: string[];
  weatherTrend: string;
}
