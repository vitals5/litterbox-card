import { describe, expect, it } from 'vitest';
import {
  formatClockTime,
  formatIntegerMetric,
  formatStatusLabel,
  formatWeight,
  normalizeTimelineEntries,
  toHaTimeValue,
  toTimeInputValue,
} from '../src/utils/format';

describe('format utilities', () => {
  it('formats kg weights with 3 decimal places and lb with 2', () => {
    expect(
      formatWeight({
        entity_id: 'sensor.w',
        state: '3.266',
        attributes: { unit_of_measurement: 'kg' },
        last_changed: '',
        last_updated: '',
      }),
    ).toBe('3.266');

    expect(
      formatWeight({
        entity_id: 'sensor.w',
        state: '7.2',
        attributes: { unit_of_measurement: 'lb' },
        last_changed: '',
        last_updated: '',
      }),
    ).toBe('7.20');

    expect(
      formatWeight(
        {
          entity_id: 'sensor.w',
          state: '3.266',
          attributes: { unit_of_measurement: 'kg' },
          last_changed: '',
          last_updated: '',
        },
        1,
      ),
    ).toBe('3.3');

    expect(formatWeight(undefined)).toBe('—');
  });

  it('formats integer metrics safely', () => {
    expect(
      formatIntegerMetric({
        entity_id: 'sensor.d',
        state: '114.2',
        attributes: {},
        last_changed: '',
        last_updated: '',
      }),
    ).toBe('114');
    expect(
      formatIntegerMetric({
        entity_id: 'sensor.d',
        state: 'unavailable',
        attributes: {},
        last_changed: '',
        last_updated: '',
      }),
    ).toBe('—');
  });

  it('converts time values between input HH:MM and HA HH:MM:SS', () => {
    expect(toTimeInputValue('22:30:00')).toBe('22:30');
    expect(toTimeInputValue('7:05')).toBe('07:05');
    expect(toTimeInputValue('invalid')).toBe('');

    expect(toHaTimeValue('22:30')).toBe('22:30:00');
    expect(toHaTimeValue('07:05:15')).toBe('07:05:15');
    expect(toHaTimeValue('25:00')).toBeNull();
  });

  it('localizes and humanizes running_status and clean_mode strings', () => {
    expect(formatStatusLabel('standby', 'en')).toBe('Standby');
    expect(formatStatusLabel('standby', 'de')).toBe('Bereit');
    expect(formatStatusLabel('cat_is_leaved', 'en')).toBe('Cat left');
    expect(formatStatusLabel('cat_is_leaved', 'de')).toBe('Katze hat Klo verlassen');
    expect(formatStatusLabel('auto_mode', 'de')).toBe('Automatik');
    expect(formatStatusLabel('custom_phase', 'en', { capitalize: true })).toBe('Custom phase');
  });

  it('deduplicates consecutive identical states and sorts newest first', () => {
    const out = normalizeTimelineEntries([
      { state: 'standby', timestamp: '2026-12-20T14:00:00Z', epochMs: 1000 },
      { state: 'standby', timestamp: '2026-12-20T14:01:00Z', epochMs: 2000 },
      { state: 'unavailable', timestamp: '2026-12-20T14:02:00Z', epochMs: 3000 },
      { state: 'cleaning', timestamp: '2026-12-20T14:03:00Z', epochMs: 4000 },
      { state: 'standby', timestamp: '2026-12-20T14:05:00Z', epochMs: 5000 },
    ]);
    expect(out.map((e) => e.state)).toEqual(['standby', 'cleaning', 'standby']);
    expect(out[0].epochMs).toBe(5000);
  });

  it('formats local clock time as HH:MM:SS', () => {
    const d = new Date(2026, 11, 20, 9, 5, 4);
    expect(formatClockTime(d.getTime())).toBe('09:05:04');
  });
});
