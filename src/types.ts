export type SupportedLanguage = 'de' | 'en';
export type LanguageConfig = 'auto' | SupportedLanguage;
export type ThemeMode = 'auto' | 'light' | 'dark';

export type OperationalState =
  | 'standby'
  | 'cleaning'
  | 'flattening'
  | 'emptying'
  | 'cat_inside'
  | 'fault'
  | 'offline';

export type AlertSeverity = 'error' | 'warning' | 'info';

export type AlertKey =
  | 'garbage_box_full'
  | 'problem'
  | 'excessive_clean_times'
  | 'no_weight';

export interface ActiveAlert {
  key: AlertKey;
  entityId: string;
  severity: AlertSeverity;
  label: string;
  detail?: string;
  faultCode?: string | number;
}

export interface HassEntityAttributes {
  friendly_name?: string;
  unit_of_measurement?: string;
  device_class?: string;
  icon?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  fault_code?: number | string;
  description?: string;
  supported_features?: number;
  [key: string]: unknown;
}

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: HassEntityAttributes;
  last_changed: string;
  last_updated: string;
  context?: {
    id: string;
    parent_id: string | null;
    user_id: string | null;
  };
}

export interface DeviceRegistryEntry {
  id: string;
  name?: string | null;
  name_by_user?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  sw_version?: string | null;
  hw_version?: string | null;
  identifiers?: Array<[string, string]>;
  connections?: Array<[string, string]>;
  disabled_by?: string | null;
}

export interface EntityRegistryDisplayEntry {
  entity_id: string;
  device_id?: string | null;
  platform?: string;
  translation_key?: string | null;
  entity_category?: 'config' | 'diagnostic' | null;
  hidden?: boolean;
  disabled_by?: string | null;
  name?: string | null;
  original_name?: string | null;
  display_precision?: number | null;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  entities?: Record<string, EntityRegistryDisplayEntry>;
  devices?: Record<string, DeviceRegistryEntry>;
  language?: string;
  locale?: {
    language: string;
    number_format?: string;
    time_format?: string;
  };
  themes?: {
    darkMode?: boolean;
  };
  callService: (
    domain: string,
    service: string,
    serviceData?: Record<string, unknown>,
    target?: { entity_id?: string | string[] },
  ) => Promise<unknown>;
  callWS?: <T = unknown>(msg: Record<string, unknown>) => Promise<T>;
  callApi?: <T = unknown>(
    method: string,
    path: string,
    parameters?: Record<string, unknown>,
  ) => Promise<T>;
}

export interface LitterboxEntityOverrides {
  running_status?: string;
  clean_mode?: string;
  cat_weight?: string;
  excretion_times_today?: string;
  last_excretion_duration?: string;
  clean_count?: string;
  garbage_box_full?: string;
  excessive_clean_times?: string;
  cleaning?: string;
  no_weight?: string;
  problem?: string;
  clean?: string;
  flatten?: string;
  empty?: string;
  factory_reset?: string;
  child_lock?: string;
  delay_clean_time?: string;
  entry_height?: string;
  kitten_mode?: string;
  entry_sensor?: string;
  beep_sound?: string;
  silent_mode?: string;
  silent_mode_start?: string;
  silent_mode_end?: string;
  weight_unit?: string;
  scale_calibration?: string;
}

export interface LitterboxSectionConfig {
  header?: boolean;
  status_row?: boolean;
  hero?: boolean;
  actions?: boolean;
  daily_record?: boolean;
  timeline?: boolean;
  alerts?: boolean;
}

export interface LitterboxCardConfig {
  type: string;
  device_id?: string;
  entity_prefix?: string;
  title?: string;
  theme?: ThemeMode;
  language?: LanguageConfig;
  confirm_empty?: boolean;
  confirm_calibration?: boolean;
  show_factory_reset?: boolean;
  show_clean_count?: boolean;
  timeline_hours?: number;
  timeline_limit?: number;
  control_debounce_ms?: number;
  sections?: LitterboxSectionConfig;
  entities?: LitterboxEntityOverrides;
}

export interface MappedLitterboxEntities {
  running_status?: string;
  clean_mode?: string;
  cat_weight?: string;
  excretion_times_today?: string;
  last_excretion_duration?: string;
  clean_count?: string;
  garbage_box_full?: string;
  excessive_clean_times?: string;
  cleaning?: string;
  no_weight?: string;
  problem?: string;
  clean?: string;
  flatten?: string;
  empty?: string;
  factory_reset?: string;
  child_lock?: string;
  delay_clean_time?: string;
  entry_height?: string;
  kitten_mode?: string;
  entry_sensor?: string;
  beep_sound?: string;
  silent_mode?: string;
  silent_mode_start?: string;
  silent_mode_end?: string;
  weight_unit?: string;
  scale_calibration?: string;
}

export interface MappedLitterboxDevice {
  deviceId?: string;
  deviceName: string;
  manufacturer?: string;
  model?: string;
  swVersion?: string;
  entities: MappedLitterboxEntities;
  allEntityIds: string[];
  settingsEntityCount: number;
}

export interface DiscoveredLitterboxDeviceOption {
  id: string;
  name: string;
  manufacturer?: string;
  model?: string;
  isLitterbox: boolean;
}

export interface TimelineEntry {
  state: string;
  timestamp: string;
  epochMs: number;
}

export interface GroupedTimeline {
  label: 'today' | 'yesterday' | string;
  entries: TimelineEntry[];
}

export interface LovelaceGridOptions {
  columns?: number | 'full';
  rows?: number | 'auto';
  min_columns?: number;
  max_columns?: number;
  min_rows?: number;
  max_rows?: number;
}

export interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
  documentationURL?: string;
}
