import type { HassEntity, HomeAssistant, TimelineEntry } from '../types';
import { normalizeTimelineEntries } from './format';

export function fireEvent<T = Record<string, unknown>>(
  node: HTMLElement,
  type: string,
  detail?: T,
): void {
  const event = new CustomEvent(type, {
    bubbles: true,
    composed: true,
    detail,
  });
  node.dispatchEvent(event);
}

export function openMoreInfo(node: HTMLElement, entityId: string | undefined): void {
  if (!entityId) {
    return;
  }
  fireEvent(node, 'hass-more-info', { entityId });
}

export function hasRelevantStateChanged(
  oldHass: HomeAssistant | undefined,
  newHass: HomeAssistant | undefined,
  entityIds: Iterable<string>,
): boolean {
  if (!oldHass && newHass) {
    return true;
  }
  if (!oldHass || !newHass) {
    return false;
  }
  if (
    oldHass.language !== newHass.language ||
    oldHass.locale?.language !== newHass.locale?.language ||
    oldHass.themes?.darkMode !== newHass.themes?.darkMode
  ) {
    return true;
  }
  if (oldHass.entities !== newHass.entities || oldHass.devices !== newHass.devices) {
    return true;
  }
  for (const entityId of entityIds) {
    const prev: HassEntity | undefined = oldHass.states[entityId];
    const next: HassEntity | undefined = newHass.states[entityId];
    if (prev !== next) {
      return true;
    }
  }
  return false;
}

interface WsHistoryEntry {
  s: string;
  lu: number;
  lc?: number;
}

interface RestHistoryEntry {
  state: string;
  last_changed?: string;
  last_updated?: string;
}

/**
 * Loads state transitions for the given entity from Home Assistant history.
 * Tries WebSocket `history/history_during_period` first, then falls back to
 * REST `history/period/...`, and finally degrades to the entity's current state.
 */
export async function fetchActivityTimeline(
  hass: HomeAssistant,
  entityId: string,
  hours = 24,
): Promise<TimelineEntry[]> {
  const safeHours = Number.isFinite(hours) && hours > 0 ? Math.min(hours, 168) : 24;
  const end = new Date();
  const start = new Date(end.getTime() - safeHours * 60 * 60 * 1000);

  if (typeof hass.callWS === 'function') {
    try {
      const response = await hass.callWS<Record<string, WsHistoryEntry[]>>({
        type: 'history/history_during_period',
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        entity_ids: [entityId],
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      const list = response?.[entityId];
      if (Array.isArray(list) && list.length > 0) {
        const mapped: TimelineEntry[] = list.map((item) => {
          const sec = typeof item.lc === 'number' ? item.lc : item.lu;
          const epochMs = sec > 1e12 ? sec : sec * 1000;
          return {
            state: String(item.s),
            timestamp: new Date(epochMs).toISOString(),
            epochMs,
          };
        });
        return normalizeTimelineEntries(mapped);
      }
    } catch {
      // Fall through to REST API fallback.
    }
  }

  if (typeof hass.callApi === 'function') {
    try {
      const path =
        `history/period/${encodeURIComponent(start.toISOString())}` +
        `?end_time=${encodeURIComponent(end.toISOString())}` +
        `&filter_entity_id=${encodeURIComponent(entityId)}` +
        `&minimal_response&no_attributes`;
      const response = await hass.callApi<RestHistoryEntry[][]>('GET', path);
      const list = Array.isArray(response) ? response[0] : undefined;
      if (Array.isArray(list) && list.length > 0) {
        const mapped: TimelineEntry[] = list.map((item) => {
          const iso = item.last_changed ?? item.last_updated ?? end.toISOString();
          return {
            state: String(item.state),
            timestamp: iso,
            epochMs: Date.parse(iso),
          };
        });
        return normalizeTimelineEntries(mapped);
      }
    } catch {
      // Fall through to current state fallback.
    }
  }

  const current = hass.states[entityId];
  if (!current) {
    return [];
  }
  const iso = current.last_changed ?? current.last_updated ?? end.toISOString();
  return normalizeTimelineEntries([
    {
      state: current.state,
      timestamp: iso,
      epochMs: Date.parse(iso),
    },
  ]);
}
