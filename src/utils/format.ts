import { localize } from '../localize';
import type {
  GroupedTimeline,
  HassEntity,
  SupportedLanguage,
  TimelineEntry,
} from '../types';

const UNAVAILABLE_STATES = new Set(['unavailable', 'unknown', 'none', 'null', '']);

export function isEntityAvailable(entity: HassEntity | undefined): entity is HassEntity {
  if (!entity) {
    return false;
  }
  return !UNAVAILABLE_STATES.has(String(entity.state).trim().toLowerCase());
}

/**
 * Checks availability for Home Assistant `button` entities, which legitimately
 * report `unknown` before they have ever been pressed.
 */
export function isButtonAvailable(entity: HassEntity | undefined): entity is HassEntity {
  if (!entity) {
    return false;
  }
  return String(entity.state).trim().toLowerCase() !== 'unavailable';
}

export function isBinarySensorOn(entity: HassEntity | undefined): boolean {
  if (!isEntityAvailable(entity)) {
    return false;
  }
  const s = String(entity.state).trim().toLowerCase();
  return s === 'on' || s === 'true' || s === '1';
}

export function isSwitchOn(entity: HassEntity | undefined): boolean {
  return isBinarySensorOn(entity);
}

export function isLockLocked(entity: HassEntity | undefined): boolean {
  if (!isEntityAvailable(entity)) {
    return false;
  }
  const s = String(entity.state).trim().toLowerCase();
  return s === 'locked' || s === 'locking';
}

export function parseNumericState(entity: HassEntity | undefined): number | null {
  if (!isEntityAvailable(entity)) {
    return null;
  }
  const value = Number.parseFloat(String(entity.state).replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/**
 * Formats cat weight while preserving 3 decimal places for kg (e.g. `3.266`)
 * or honoring explicit `displayPrecision` when supplied by the entity registry.
 */
export function formatWeight(
  entity: HassEntity | undefined,
  displayPrecision?: number | null,
): string {
  const num = parseNumericState(entity);
  if (num === null) {
    return '—';
  }
  const unit = String(entity?.attributes.unit_of_measurement ?? 'kg')
    .trim()
    .toLowerCase();
  let decimals: number;
  if (typeof displayPrecision === 'number' && displayPrecision >= 0 && displayPrecision <= 4) {
    decimals = displayPrecision;
  } else if (unit === 'kg') {
    decimals = 3;
  } else if (unit === 'lb' || unit === 'lbs') {
    decimals = 2;
  } else {
    decimals = Number.isInteger(num) ? 0 : 2;
  }
  return num.toFixed(decimals);
}

/**
 * Formats an integer count or duration metric (`4`, `114`).
 */
export function formatIntegerMetric(entity: HassEntity | undefined): string {
  const num = parseNumericState(entity);
  if (num === null) {
    return '—';
  }
  return String(Math.round(num));
}

/**
 * Converts a Home Assistant time entity state (`HH:MM:SS` or `HH:MM`) to `<input type="time">` value (`HH:MM`).
 */
export function toTimeInputValue(raw: string | undefined): string {
  if (!raw) {
    return '';
  }
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) {
    return '';
  }
  const hh = match[1].padStart(2, '0');
  const mm = match[2];
  return `${hh}:${mm}`;
}

/**
 * Normalizes an `<input type="time">` value (`HH:MM`) or `HH:MM:SS` string to `HH:MM:SS`
 * as required by Home Assistant's `time.set_value` service.
 */
export function toHaTimeValue(raw: string): string | null {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) {
    return null;
  }
  const hh = Number.parseInt(match[1], 10);
  const mm = Number.parseInt(match[2], 10);
  const ss = match[3] ? Number.parseInt(match[3], 10) : 0;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59 || ss < 0 || ss > 59) {
    return null;
  }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

/**
 * Humanizes and localizes raw Tuya string states from `running_status` (DP 116)
 * or `clean_mode` (DP 105), e.g. `cat_is_leaved` -> `Cat left` / `Katze hat Klo verlassen`.
 */
export function formatStatusLabel(
  rawState: string | undefined,
  lang: SupportedLanguage,
  options?: { capitalize?: boolean; keepRawFallback?: boolean },
): string {
  if (!rawState) {
    return '—';
  }
  const trimmed = rawState.trim();
  if (UNAVAILABLE_STATES.has(trimmed.toLowerCase())) {
    return localize(lang, 'card.unavailable');
  }
  const normalizedKey = trimmed
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^\w]/g, '');

  const translationKey = `state.${normalizedKey}`;
  const translated = localize(lang, translationKey);
  if (translated !== translationKey) {
    return translated;
  }

  if (options?.keepRawFallback) {
    return trimmed;
  }

  const humanized = trimmed.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (options?.capitalize && humanized.length > 0) {
    return humanized.charAt(0).toUpperCase() + humanized.slice(1);
  }
  return humanized;
}

/**
 * Formats an ISO timestamp or epoch milliseconds into `HH:MM:SS` in local time.
 */
export function formatClockTime(timestampMs: number): string {
  const date = new Date(timestampMs);
  if (Number.isNaN(date.getTime())) {
    return '--:--:--';
  }
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/**
 * Filters unavailable states, deduplicates consecutive identical states,
 * and returns entries sorted newest-first.
 */
export function normalizeTimelineEntries(rawEntries: TimelineEntry[]): TimelineEntry[] {
  const ascending = rawEntries
    .filter((entry) => {
      if (!Number.isFinite(entry.epochMs)) {
        return false;
      }
      return !UNAVAILABLE_STATES.has(entry.state.trim().toLowerCase());
    })
    .sort((a, b) => a.epochMs - b.epochMs);

  const deduped: TimelineEntry[] = [];
  for (const entry of ascending) {
    const cleanState = entry.state.trim();
    const prev = deduped[deduped.length - 1];
    if (prev && prev.state.toLowerCase() === cleanState.toLowerCase()) {
      continue;
    }
    deduped.push({
      state: cleanState,
      timestamp: entry.timestamp,
      epochMs: entry.epochMs,
    });
  }

  return deduped.reverse();
}

/**
 * Groups newest-first timeline entries into Today / Yesterday / formatted date buckets.
 */
export function groupTimelineEntries(
  entries: TimelineEntry[],
  lang: SupportedLanguage,
  nowMs: number = Date.now(),
): GroupedTimeline[] {
  if (entries.length === 0) {
    return [];
  }
  const today = new Date(nowMs);
  const yesterday = new Date(nowMs);
  yesterday.setDate(today.getDate() - 1);

  const todayKey = toDayKey(today);
  const yesterdayKey = toDayKey(yesterday);

  const groups: GroupedTimeline[] = [];
  const indexByKey = new Map<string, number>();

  for (const entry of entries) {
    const d = new Date(entry.epochMs);
    const key = toDayKey(d);
    let label: string;
    if (key === todayKey) {
      label = 'today';
    } else if (key === yesterdayKey) {
      label = 'yesterday';
    } else {
      label = d.toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-US', {
        month: 'short',
        day: 'numeric',
      });
    }

    const existingIdx = indexByKey.get(key);
    if (existingIdx !== undefined) {
      groups[existingIdx].entries.push(entry);
    } else {
      indexByKey.set(key, groups.length);
      groups.push({ label, entries: [entry] });
    }
  }

  return groups;
}
