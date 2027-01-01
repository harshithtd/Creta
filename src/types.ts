export type ScreenId =
  | 'home'
  | 'navigation'
  | 'music'
  | 'phone'
  | 'apps'
  | 'sport'
  | 'engine'
  | 'car-library'
  | 'widgets'
  | 'settings';

export type ThemeId =
  | 'classic'
  | 'red'
  | 'blue'
  | 'amber'
  | 'violet'
  | 'ember'
  | 'green';

export interface ColorTheme {
  id: ThemeId;
  name: string;
  accent: string;
  accentRgb: string;
  waveA: string;
  waveB: string;
  waveC: string;
  description: string;
}

export interface HeadlightPoint {
  x: number; // percentage 0..100
  y: number; // percentage 0..100
}

export type RimFinishId = 'silver' | 'gunmetal' | 'black' | 'bronze' | 'machined';

export type PlateStyleId = 'none' | 'classic' | 'punjab' | 'islamabad' | 'sindh';

export interface CarModel {
  id: string;
  brand: string;
  model: string;
  displayTitle: string;
  kicker: string;
  years: string;
  category: 'Sedan' | 'Hatchback' | 'SUV' | 'Sport';
  image: string;
  redlineRpm: number;
  maxSpeed: number;
  zeroToHundredRef: number;
  headlights: [HeadlightPoint, HeadlightPoint];
  platePos: { x: number; y: number; scale?: number; skewY?: number };
  baseHueNote?: string;
}

export interface PaintColor {
  id: string;
  name: string;
  swatch: string;
  tintHex: string | null; // null keeps original neutral studio paint
  opacity: number;
  brightness?: number;
  contrast?: number;
  saturate?: number;
}

export type WidgetMetricId =
  | 'driveTime'
  | 'date'
  | 'outsideTemp'
  | 'speedGps'
  | 'speed'
  | 'rpm'
  | 'coolant'
  | 'battery'
  | 'fuel'
  | 'intakeAir'
  | 'engineLoad'
  | 'throttle'
  | 'oilTemp'
  | 'boost'
  | 'airFuel'
  | 'timing';

export interface MetricDefinition {
  id: WidgetMetricId;
  label: string;
  shortLabel: string;
  group: 'every-car' | 'obd';
  unit: string;
  hint: string;
  explanation: string;
  normalRange: string;
  min: number;
  max: number;
}

export interface TelemetryState {
  rpm: number;
  speed: number;
  coolant: number; // C
  outsideTemp: number; // C
  battery: number; // V
  fuel: number; // %
  intakeAir: number; // C
  intakePressure: number; // kPa
  airflow: number; // g/s
  engineLoad: number; // %
  throttle: number; // %
  oilTemp: number; // C
  boost: number; // bar
  airFuel: number; // AFR ratio
  fuelTrim: number; // %
  learnedTrim: number; // %
  timing: number; // degrees
  driveSeconds: number;
  distanceKm: number;
}

export interface FaultCode {
  code: string;
  title: string;
  severity: 'info' | 'caution' | 'critical';
  summary: string;
  causes: string[];
  action: string;
}

export interface WarningRule {
  id: string;
  label: string;
  metric: 'coolant' | 'battery' | 'rpm' | 'fuel';
  threshold: number;
  unit: string;
  direction: 'above' | 'below';
  enabled: boolean;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  duration: number;
  bpm: number;
  baseFreq: number;
  chord: number[];
  palette: [string, string, string];
  customUrl?: string;
}

export type ObdMode = 'demo' | 'off' | 'bluetooth' | 'wifi';

export type DriveMode = 'idle' | 'city' | 'highway' | 'sport';

export interface PersonalBests {
  '0-60': number | null;
  '0-80': number | null;
  '0-100': number | null;
}

export interface RunResult {
  target: '0-60' | '0-80' | '0-100';
  elapsed: number;
  t60: number | null;
  t80: number | null;
  t100: number | null;
  peakSpeed: number;
  peakRpm: number;
  isNewBest: boolean;
  timestamp: string;
}

export type BadgeStyleId =
  | 'initial'
  | 'Honda'
  | 'Toyota'
  | 'Suzuki'
  | 'Hyundai'
  | 'Kia'
  | 'BMW'
  | 'Porsche';

export interface AppSettings {
  driverName: string;
  welcomeTitle: string;
  badgeStyle: BadgeStyleId;
  themeId: ThemeId;
  carId: string;
  paintId: string;
  rimId: RimFinishId;
  plateStyle: PlateStyleId;
  plateText: string;
  customCarPhoto: string | null;
  customHeadlights: [HeadlightPoint, HeadlightPoint];
  welcomeEnabled: boolean;
  welcomeSpeech: boolean;
  goodbyeEnabled: boolean;
  customWelcomeAudio: string | null;
  customWelcomeAudioName: string | null;
  headlightsOn: boolean;
  daylightBoost: boolean;
  unitsSpeed: 'kmh' | 'mph';
  unitsTemp: 'c' | 'f';
  obdMode: ObdMode;
  obdAddress: string;
  widgets: [WidgetMetricId, WidgetMetricId, WidgetMetricId, WidgetMetricId];
  bests: PersonalBests;
  warningChime: boolean;
  warnings: WarningRule[];
  carplayPackage: string;
  androidAutoPackage: string;
  defaultPhoneLink: 'carplay' | 'android-auto';
  btAutoPlay: boolean;
}

export interface NavDestination {
  id: string;
  name: string;
  subtitle: string;
  distanceKm: number;
  etaMin: number;
  nextTurn: string;
  turnDistance: string;
  waypoints: Array<[number, number]>; // normalized 0..100
}

export interface ContactItem {
  id: string;
  name: string;
  number: string;
  category: 'Favorite' | 'Recent' | 'Service';
  lastTime?: string;
}
