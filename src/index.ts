import './card';
import './editor';
import type { CustomCardEntry } from './types';

export { LitterboxCard } from './card';
export { LitterboxCardEditor } from './editor';
export { LitterboxSvg } from './components/litterbox-svg';
export { LitterboxSettingsPanel } from './components/settings-panel';
export { LitterboxActivityTimeline } from './components/activity-timeline';
export {
  computeActiveAlerts,
  computeOperationalState,
  discoverLitterboxEntities,
  getLitterboxDevices,
  isBinMisplaced,
} from './discovery/litterbox-mapper';
export type {
  ActiveAlert,
  CustomCardEntry,
  HomeAssistant,
  LanguageConfig,
  LitterboxCardConfig,
  LitterboxEntityOverrides,
  LitterboxSectionConfig,
  MappedLitterboxDevice,
  OperationalState,
  SupportedLanguage,
  ThemeMode,
  TimelineEntry,
} from './types';

declare global {
  interface Window {
    customCards?: CustomCardEntry[];
  }
}

const CARD_ENTRY: CustomCardEntry = {
  type: 'litterbox-card',
  name: 'Litterbox Card (Thereye ER-SC08)',
  description:
    'Interactive Home Assistant card for the Thereye ER-SC08 smart cat litter box via tuya-local.',
  preview: true,
  documentationURL: 'https://github.com/vitals5/litterbox-card',
};

if (typeof window !== 'undefined') {
  window.customCards = window.customCards ?? [];
  if (!window.customCards.some((card) => card.type === CARD_ENTRY.type)) {
    window.customCards.push(CARD_ENTRY);
  }
}
