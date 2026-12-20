import { vi } from 'vitest';
import type { HassEntity, HomeAssistant } from '../src/types';

export const DEMO_DEVICE_ID = 'device_thereye_ersc08';

function entity(
  entity_id: string,
  state: string,
  friendly_name: string,
  attributes: Record<string, unknown> = {},
  last_changed = '2026-12-20T14:03:04.000Z',
): HassEntity {
  return {
    entity_id,
    state,
    last_changed,
    last_updated: last_changed,
    attributes: { friendly_name, ...attributes },
  };
}

export function createThereyeHass(
  overrides: Partial<HomeAssistant> = {},
): HomeAssistant {
  const states: Record<string, HassEntity> = {
    'sensor.cat_litter_box_running_status': entity(
      'sensor.cat_litter_box_running_status',
      'standby',
      'Running status',
      {},
      '2026-12-20T14:03:04.000Z',
    ),
    'sensor.cat_litter_box_clean_mode': entity(
      'sensor.cat_litter_box_clean_mode',
      'auto_mode',
      'Clean mode',
    ),
    'sensor.cat_litter_box_cat_weight': entity(
      'sensor.cat_litter_box_cat_weight',
      '3.266',
      'Cat weight',
      { unit_of_measurement: 'kg', device_class: 'weight' },
    ),
    'sensor.cat_litter_box_excretion_times_today': entity(
      'sensor.cat_litter_box_excretion_times_today',
      '4',
      'Excretion times today',
      { unit_of_measurement: 'times' },
    ),
    'sensor.cat_litter_box_last_excretion_duration': entity(
      'sensor.cat_litter_box_last_excretion_duration',
      '114',
      'Last excretion duration',
      { unit_of_measurement: 's', device_class: 'duration' },
    ),
    'sensor.cat_litter_box_clean_count': entity(
      'sensor.cat_litter_box_clean_count',
      '19',
      'Clean count',
      { unit_of_measurement: 'times' },
    ),
    'binary_sensor.cat_litter_box_garbage_box_full': entity(
      'binary_sensor.cat_litter_box_garbage_box_full',
      'off',
      'Garbage box full',
      { device_class: 'problem' },
    ),
    'binary_sensor.cat_litter_box_excessive_clean_times': entity(
      'binary_sensor.cat_litter_box_excessive_clean_times',
      'off',
      'Excessive clean times',
      { device_class: 'problem' },
    ),
    'binary_sensor.cat_litter_box_cleaning': entity(
      'binary_sensor.cat_litter_box_cleaning',
      'off',
      'Cleaning',
      { device_class: 'running' },
    ),
    'binary_sensor.cat_litter_box_no_weight': entity(
      'binary_sensor.cat_litter_box_no_weight',
      'off',
      'No weight',
      { device_class: 'problem' },
    ),
    'binary_sensor.cat_litter_box_problem': entity(
      'binary_sensor.cat_litter_box_problem',
      'off',
      'Problem',
      { device_class: 'problem', fault_code: 0, description: 'ok' },
    ),
    'button.cat_litter_box_clean': entity('button.cat_litter_box_clean', 'unknown', 'Clean'),
    'button.cat_litter_box_flatten': entity('button.cat_litter_box_flatten', 'unknown', 'Flatten'),
    'button.cat_litter_box_empty': entity('button.cat_litter_box_empty', 'unknown', 'Empty'),
    'button.cat_litter_box_factory_reset': entity(
      'button.cat_litter_box_factory_reset',
      'unknown',
      'Factory reset',
    ),
    'lock.cat_litter_box_child_lock': entity(
      'lock.cat_litter_box_child_lock',
      'unlocked',
      'Child lock',
    ),
    'number.cat_litter_box_delay_clean_time': entity(
      'number.cat_litter_box_delay_clean_time',
      '5',
      'Delay clean time',
      { min: 1, max: 30, unit_of_measurement: 'min' },
    ),
    'number.cat_litter_box_entry_height': entity(
      'number.cat_litter_box_entry_height',
      '2',
      'Entry height',
      { min: 0, max: 3 },
    ),
    'switch.cat_litter_box_kitten_mode': entity(
      'switch.cat_litter_box_kitten_mode',
      'off',
      'Kitten mode',
    ),
    'switch.cat_litter_box_entry_sensor': entity(
      'switch.cat_litter_box_entry_sensor',
      'on',
      'Entry sensor',
    ),
    'switch.cat_litter_box_beep_sound': entity(
      'switch.cat_litter_box_beep_sound',
      'on',
      'Beep sound',
    ),
    'switch.cat_litter_box_silent_mode': entity(
      'switch.cat_litter_box_silent_mode',
      'off',
      'Silent mode',
    ),
    'time.cat_litter_box_silent_mode_start': entity(
      'time.cat_litter_box_silent_mode_start',
      '22:00:00',
      'Silent mode start',
    ),
    'time.cat_litter_box_silent_mode_end': entity(
      'time.cat_litter_box_silent_mode_end',
      '07:00:00',
      'Silent mode end',
    ),
    'select.cat_litter_box_weight_unit': entity(
      'select.cat_litter_box_weight_unit',
      'kg',
      'Weight unit',
      { options: ['kg', 'lb'] },
    ),
    'switch.cat_litter_box_scale_calibration': entity(
      'switch.cat_litter_box_scale_calibration',
      'off',
      'Scale calibration',
    ),
    // Unrelated entity to verify filtering
    'sensor.living_room_temperature': entity(
      'sensor.living_room_temperature',
      '21.5',
      'Living room temperature',
      { unit_of_measurement: '°C' },
    ),
  };

  const entities: NonNullable<HomeAssistant['entities']> = {};
  for (const id of Object.keys(states)) {
    if (id.startsWith('sensor.living_room')) continue;
    entities[id] = {
      entity_id: id,
      device_id: DEMO_DEVICE_ID,
      platform: 'tuya_local',
      translation_key: id.endsWith('child_lock')
        ? 'child_lock'
        : id.endsWith('factory_reset')
          ? 'factory_reset'
          : undefined,
    };
  }

  return {
    states,
    entities,
    devices: {
      [DEMO_DEVICE_ID]: {
        id: DEMO_DEVICE_ID,
        name: 'Cat litter box',
        manufacturer: 'Thereye',
        model: 'ER-SC08',
        identifiers: [['tuya_local', 'r1eeaugzokhx79di']],
      },
      other_dev: {
        id: 'other_dev',
        name: 'Thermometer',
        manufacturer: 'Xiaomi',
        model: 'LYWSD03MMC',
      },
    },
    language: 'en',
    locale: { language: 'en' },
    themes: { darkMode: false },
    callService: vi.fn().mockResolvedValue(undefined),
    callWS: vi.fn().mockResolvedValue({
      'sensor.cat_litter_box_running_status': [
        { s: 'cat_is_leaved', lu: Date.parse('2026-12-20T14:00:00.000Z') / 1000 },
        { s: 'standby', lu: Date.parse('2026-12-20T14:03:04.000Z') / 1000 },
      ],
    }),
    ...overrides,
  };
}
