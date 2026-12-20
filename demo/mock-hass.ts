import type { HassEntity, HomeAssistant } from '../src/types';

export type DemoScenario = 'standby' | 'cleaning' | 'cat_inside' | 'bin_full' | 'fault';

const DEVICE_ID = 'thereye_ersc08_demo_1';

function makeEntity(
  entity_id: string,
  state: string,
  friendly_name: string,
  attributes: Record<string, unknown> = {},
  lastChangedIso?: string,
): HassEntity {
  const ts = lastChangedIso ?? new Date().toISOString();
  return {
    entity_id,
    state,
    last_changed: ts,
    last_updated: ts,
    attributes: {
      friendly_name,
      ...attributes,
    },
  };
}

function minutesAgoIso(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

export function createMockHistory() {
  return [
    { s: 'cat_in', lu: Date.parse(minutesAgoIso(185)) / 1000 },
    { s: 'cat_is_leaved', lu: Date.parse(minutesAgoIso(183)) / 1000 },
    { s: 'cleaning', lu: Date.parse(minutesAgoIso(178)) / 1000 },
    { s: 'standby', lu: Date.parse(minutesAgoIso(175)) / 1000 },
    { s: 'cat_in', lu: Date.parse(minutesAgoIso(18)) / 1000 },
    { s: 'cat_is_leaved', lu: Date.parse(minutesAgoIso(16)) / 1000 },
    { s: 'standby', lu: Date.parse(minutesAgoIso(13)) / 1000 },
  ];
}

export function createDemoHass(
  onUpdate: (next: HomeAssistant) => void,
  language: 'de' | 'en' = 'en',
  darkMode = false,
): HomeAssistant {
  const historyList = createMockHistory();

  const states: Record<string, HassEntity> = {
    'sensor.cat_litter_box_running_status': makeEntity(
      'sensor.cat_litter_box_running_status',
      'standby',
      'Running status',
      {},
      minutesAgoIso(13),
    ),
    'sensor.cat_litter_box_clean_mode': makeEntity(
      'sensor.cat_litter_box_clean_mode',
      'auto_mode',
      'Clean mode',
    ),
    'sensor.cat_litter_box_cat_weight': makeEntity(
      'sensor.cat_litter_box_cat_weight',
      '3.266',
      'Cat weight',
      { unit_of_measurement: 'kg', device_class: 'weight' },
    ),
    'sensor.cat_litter_box_excretion_times_today': makeEntity(
      'sensor.cat_litter_box_excretion_times_today',
      '4',
      'Excretion times today',
      { unit_of_measurement: 'times' },
    ),
    'sensor.cat_litter_box_last_excretion_duration': makeEntity(
      'sensor.cat_litter_box_last_excretion_duration',
      '114',
      'Last excretion duration',
      { unit_of_measurement: 's', device_class: 'duration' },
    ),
    'sensor.cat_litter_box_clean_count': makeEntity(
      'sensor.cat_litter_box_clean_count',
      '42',
      'Clean count',
      { unit_of_measurement: 'times' },
    ),
    'binary_sensor.cat_litter_box_garbage_box_full': makeEntity(
      'binary_sensor.cat_litter_box_garbage_box_full',
      'off',
      'Garbage box full',
      { device_class: 'problem' },
    ),
    'binary_sensor.cat_litter_box_excessive_clean_times': makeEntity(
      'binary_sensor.cat_litter_box_excessive_clean_times',
      'off',
      'Excessive clean times',
      { device_class: 'problem' },
    ),
    'binary_sensor.cat_litter_box_cleaning': makeEntity(
      'binary_sensor.cat_litter_box_cleaning',
      'off',
      'Cleaning',
      { device_class: 'running' },
    ),
    'binary_sensor.cat_litter_box_no_weight': makeEntity(
      'binary_sensor.cat_litter_box_no_weight',
      'off',
      'No weight',
      { device_class: 'problem' },
    ),
    'binary_sensor.cat_litter_box_problem': makeEntity(
      'binary_sensor.cat_litter_box_problem',
      'off',
      'Problem',
      { device_class: 'problem', fault_code: 0, description: 'ok' },
    ),
    'button.cat_litter_box_clean': makeEntity('button.cat_litter_box_clean', 'unknown', 'Clean'),
    'button.cat_litter_box_flatten': makeEntity('button.cat_litter_box_flatten', 'unknown', 'Flatten'),
    'button.cat_litter_box_empty': makeEntity('button.cat_litter_box_empty', 'unknown', 'Empty'),
    'button.cat_litter_box_factory_reset': makeEntity(
      'button.cat_litter_box_factory_reset',
      'unknown',
      'Factory reset',
    ),
    'lock.cat_litter_box_child_lock': makeEntity(
      'lock.cat_litter_box_child_lock',
      'unlocked',
      'Child lock',
    ),
    'number.cat_litter_box_delay_clean_time': makeEntity(
      'number.cat_litter_box_delay_clean_time',
      '5',
      'Delay clean time',
      { min: 1, max: 30, unit_of_measurement: 'min' },
    ),
    'number.cat_litter_box_entry_height': makeEntity(
      'number.cat_litter_box_entry_height',
      '1',
      'Entry height',
      { min: 0, max: 3 },
    ),
    'switch.cat_litter_box_kitten_mode': makeEntity(
      'switch.cat_litter_box_kitten_mode',
      'off',
      'Kitten mode',
    ),
    'switch.cat_litter_box_entry_sensor': makeEntity(
      'switch.cat_litter_box_entry_sensor',
      'on',
      'Entry sensor',
    ),
    'switch.cat_litter_box_beep_sound': makeEntity(
      'switch.cat_litter_box_beep_sound',
      'on',
      'Beep sound',
    ),
    'switch.cat_litter_box_silent_mode': makeEntity(
      'switch.cat_litter_box_silent_mode',
      'on',
      'Silent mode',
    ),
    'time.cat_litter_box_silent_mode_start': makeEntity(
      'time.cat_litter_box_silent_mode_start',
      '22:00:00',
      'Silent mode start',
    ),
    'time.cat_litter_box_silent_mode_end': makeEntity(
      'time.cat_litter_box_silent_mode_end',
      '07:00:00',
      'Silent mode end',
    ),
    'select.cat_litter_box_weight_unit': makeEntity(
      'select.cat_litter_box_weight_unit',
      'kg',
      'Weight unit',
      { options: ['kg', 'lb'] },
    ),
    'switch.cat_litter_box_scale_calibration': makeEntity(
      'switch.cat_litter_box_scale_calibration',
      'off',
      'Scale calibration',
    ),
  };

  const entitiesRegistry: NonNullable<HomeAssistant['entities']> = {};
  for (const entityId of Object.keys(states)) {
    entitiesRegistry[entityId] = {
      entity_id: entityId,
      device_id: DEVICE_ID,
      platform: 'tuya_local',
      translation_key: entityId.endsWith('child_lock')
        ? 'child_lock'
        : entityId.endsWith('factory_reset')
          ? 'factory_reset'
          : undefined,
    };
  }

  let currentHass: HomeAssistant;

  const setEntityState = (
    entityId: string,
    newState: string,
    extraAttrs?: Record<string, unknown>,
  ) => {
    const prev = currentHass.states[entityId];
    if (!prev) return;
    const now = new Date().toISOString();
    currentHass = {
      ...currentHass,
      states: {
        ...currentHass.states,
        [entityId]: {
          ...prev,
          state: newState,
          last_changed: now,
          last_updated: now,
          attributes: extraAttrs ? { ...prev.attributes, ...extraAttrs } : prev.attributes,
        },
      },
    };
    onUpdate(currentHass);
  };

  currentHass = {
    states,
    entities: entitiesRegistry,
    devices: {
      [DEVICE_ID]: {
        id: DEVICE_ID,
        name: 'Cat litter box',
        manufacturer: 'Thereye',
        model: 'ER-SC08',
        identifiers: [['tuya_local', 'r1eeaugzokhx79di']],
      },
    },
    language,
    locale: { language },
    themes: { darkMode },
    async callWS<T = unknown>(msg: Record<string, unknown>): Promise<T> {
      if (msg.type === 'history/history_during_period') {
        return {
          'sensor.cat_litter_box_running_status': historyList,
        } as T;
      }
      return {} as T;
    },
    async callService(domain, service, data) {
      const entityId = String(data?.entity_id ?? '');
      console.info(`[demo callService] ${domain}.${service}`, data);

      if (domain === 'lock' && entityId) {
        setEntityState(entityId, service === 'lock' ? 'locked' : 'unlocked');
      } else if (domain === 'switch' && entityId) {
        setEntityState(entityId, service === 'turn_on' ? 'on' : 'off');
      } else if (domain === 'number' && service === 'set_value' && entityId) {
        setEntityState(entityId, String(data?.value ?? '0'));
      } else if (domain === 'time' && service === 'set_value' && entityId) {
        setEntityState(entityId, String(data?.time ?? '00:00:00'));
      } else if (domain === 'select' && service === 'select_option' && entityId) {
        const option = String(data?.option ?? 'kg');
        setEntityState(entityId, option);
        if (entityId === 'select.cat_litter_box_weight_unit') {
          const prevW = parseFloat(currentHass.states['sensor.cat_litter_box_cat_weight'].state);
          const nextW = option === 'lb' ? (prevW * 2.20462).toFixed(2) : (prevW / 2.20462).toFixed(3);
          setEntityState('sensor.cat_litter_box_cat_weight', nextW, { unit_of_measurement: option });
        }
      } else if (domain === 'button' && service === 'press') {
        if (entityId.endsWith('_clean')) {
          setEntityState('binary_sensor.cat_litter_box_cleaning', 'on');
          setEntityState('sensor.cat_litter_box_running_status', 'cleaning');
          const count = Number(currentHass.states['sensor.cat_litter_box_clean_count'].state) + 1;
          setEntityState('sensor.cat_litter_box_clean_count', String(count));
        } else if (entityId.endsWith('_flatten')) {
          setEntityState('binary_sensor.cat_litter_box_cleaning', 'off');
          setEntityState('sensor.cat_litter_box_running_status', 'flattening');
        } else if (entityId.endsWith('_empty')) {
          setEntityState('binary_sensor.cat_litter_box_cleaning', 'off');
          setEntityState('sensor.cat_litter_box_running_status', 'emptying');
        }
      }
    },
  };

  return currentHass;
}

export function applyDemoScenario(
  hass: HomeAssistant,
  scenario: DemoScenario,
  onUpdate: (next: HomeAssistant) => void,
): void {
  const now = new Date().toISOString();
  const patch = (id: string, state: string, attrs?: Record<string, unknown>) => ({
    ...hass.states[id],
    state,
    last_changed: now,
    last_updated: now,
    attributes: attrs ? { ...hass.states[id].attributes, ...attrs } : hass.states[id].attributes,
  });

  const nextStates: Record<string, HassEntity> = {
    ...hass.states,
    'binary_sensor.cat_litter_box_cleaning': patch('binary_sensor.cat_litter_box_cleaning', 'off'),
    'binary_sensor.cat_litter_box_garbage_box_full': patch('binary_sensor.cat_litter_box_garbage_box_full', 'off'),
    'binary_sensor.cat_litter_box_problem': patch('binary_sensor.cat_litter_box_problem', 'off', {
      fault_code: 0,
      description: 'ok',
    }),
    'sensor.cat_litter_box_running_status': patch('sensor.cat_litter_box_running_status', 'standby'),
  };

  if (scenario === 'cleaning') {
    nextStates['binary_sensor.cat_litter_box_cleaning'] = patch('binary_sensor.cat_litter_box_cleaning', 'on');
    nextStates['sensor.cat_litter_box_running_status'] = patch('sensor.cat_litter_box_running_status', 'cleaning');
  } else if (scenario === 'cat_inside') {
    nextStates['sensor.cat_litter_box_running_status'] = patch('sensor.cat_litter_box_running_status', 'cat_in');
  } else if (scenario === 'bin_full') {
    nextStates['binary_sensor.cat_litter_box_garbage_box_full'] = patch('binary_sensor.cat_litter_box_garbage_box_full', 'on');
  } else if (scenario === 'fault') {
    nextStates['binary_sensor.cat_litter_box_problem'] = patch('binary_sensor.cat_litter_box_problem', 'on', {
      fault_code: 8,
      description: 'Waste bin misplaced',
    });
  }

  onUpdate({ ...hass, states: nextStates });
}
