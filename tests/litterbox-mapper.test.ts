import { describe, expect, it } from 'vitest';
import {
  computeActiveAlerts,
  computeOperationalState,
  discoverLitterboxEntities,
  getLitterboxDevices,
  isBinMisplaced,
} from '../src/discovery/litterbox-mapper';
import { DEMO_DEVICE_ID, createThereyeHass } from './fixtures';

describe('litterbox-mapper', () => {
  it('auto-discovers all 26 Thereye ER-SC08 entities by device metadata', () => {
    const hass = createThereyeHass();
    const devices = getLitterboxDevices(hass);
    expect(devices[0].id).toBe(DEMO_DEVICE_ID);
    expect(devices[0].isLitterbox).toBe(true);

    const mapped = discoverLitterboxEntities(hass, {
      type: 'custom:litterbox-card',
    });

    expect(mapped.deviceId).toBe(DEMO_DEVICE_ID);
    expect(mapped.deviceName).toBe('ER-SC08');
    expect(mapped.entities.running_status).toBe('sensor.cat_litter_box_running_status');
    expect(mapped.entities.clean_mode).toBe('sensor.cat_litter_box_clean_mode');
    expect(mapped.entities.cat_weight).toBe('sensor.cat_litter_box_cat_weight');
    expect(mapped.entities.excretion_times_today).toBe('sensor.cat_litter_box_excretion_times_today');
    expect(mapped.entities.last_excretion_duration).toBe('sensor.cat_litter_box_last_excretion_duration');
    expect(mapped.entities.clean_count).toBe('sensor.cat_litter_box_clean_count');
    expect(mapped.entities.garbage_box_full).toBe('binary_sensor.cat_litter_box_garbage_box_full');
    expect(mapped.entities.excessive_clean_times).toBe('binary_sensor.cat_litter_box_excessive_clean_times');
    expect(mapped.entities.cleaning).toBe('binary_sensor.cat_litter_box_cleaning');
    expect(mapped.entities.no_weight).toBe('binary_sensor.cat_litter_box_no_weight');
    expect(mapped.entities.problem).toBe('binary_sensor.cat_litter_box_problem');
    expect(mapped.entities.clean).toBe('button.cat_litter_box_clean');
    expect(mapped.entities.flatten).toBe('button.cat_litter_box_flatten');
    expect(mapped.entities.empty).toBe('button.cat_litter_box_empty');
    expect(mapped.entities.factory_reset).toBe('button.cat_litter_box_factory_reset');
    expect(mapped.entities.child_lock).toBe('lock.cat_litter_box_child_lock');
    expect(mapped.entities.delay_clean_time).toBe('number.cat_litter_box_delay_clean_time');
    expect(mapped.entities.entry_height).toBe('number.cat_litter_box_entry_height');
    expect(mapped.entities.kitten_mode).toBe('switch.cat_litter_box_kitten_mode');
    expect(mapped.entities.entry_sensor).toBe('switch.cat_litter_box_entry_sensor');
    expect(mapped.entities.beep_sound).toBe('switch.cat_litter_box_beep_sound');
    expect(mapped.entities.silent_mode).toBe('switch.cat_litter_box_silent_mode');
    expect(mapped.entities.silent_mode_start).toBe('time.cat_litter_box_silent_mode_start');
    expect(mapped.entities.silent_mode_end).toBe('time.cat_litter_box_silent_mode_end');
    expect(mapped.entities.weight_unit).toBe('select.cat_litter_box_weight_unit');
    expect(mapped.entities.scale_calibration).toBe('switch.cat_litter_box_scale_calibration');
    expect(mapped.settingsEntityCount).toBe(10);
  });

  it('supports entity_prefix fallback without registries and honors manual overrides', () => {
    const hass = createThereyeHass({ devices: undefined, entities: undefined });
    const mapped = discoverLitterboxEntities(hass, {
      type: 'custom:litterbox-card',
      entity_prefix: 'cat_litter_box',
      entities: {
        cat_weight: 'sensor.custom_weight',
      },
    });
    expect(mapped.entities.cat_weight).toBe('sensor.custom_weight');
    expect(mapped.entities.clean).toBe('button.cat_litter_box_clean');
  });

  it('computes German alerts and operational states accurately', () => {
    const hass = createThereyeHass();
    hass.states['binary_sensor.cat_litter_box_garbage_box_full'].state = 'on';
    hass.states['binary_sensor.cat_litter_box_problem'].state = 'on';
    hass.states['binary_sensor.cat_litter_box_problem'].attributes = {
      fault_code: 8,
      description: 'Waste bin misplaced',
    };

    const mapped = discoverLitterboxEntities(hass, { type: 'custom:litterbox-card' });
    const alerts = computeActiveAlerts(hass, mapped, 'de');

    expect(alerts).toHaveLength(2);
    expect(alerts[0].label).toBe('Abfallbehälter falsch eingesetzt');
    expect(alerts[0].detail).toBe('Code 8');
    expect(alerts[1].label).toBe('Abfallbehälter ist voll');
    expect(isBinMisplaced(hass, mapped)).toBe(true);
    expect(computeOperationalState(hass, mapped)).toBe('fault');
  });

  it('detects German entity names via fallback scan', () => {
    const hass = createThereyeHass({
      devices: undefined,
      entities: undefined,
      states: {
        'sensor.katzenklo_katzengewicht': {
          entity_id: 'sensor.katzenklo_katzengewicht',
          state: '4.120',
          attributes: { friendly_name: 'Katzengewicht', unit_of_measurement: 'kg' },
          last_changed: '',
          last_updated: '',
        },
        'button.katzenklo_reinigen': {
          entity_id: 'button.katzenklo_reinigen',
          state: 'unknown',
          attributes: { friendly_name: 'Reinigen' },
          last_changed: '',
          last_updated: '',
        },
      },
    });
    const mapped = discoverLitterboxEntities(hass, {
      type: 'custom:litterbox-card',
      entity_prefix: 'katzenklo',
    });
    expect(mapped.entities.cat_weight).toBe('sensor.katzenklo_katzengewicht');
    expect(mapped.entities.clean).toBe('button.katzenklo_reinigen');
  });
});
