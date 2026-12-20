import { localize, translateFaultDescription } from '../localize';
import type {
  ActiveAlert,
  DeviceRegistryEntry,
  DiscoveredLitterboxDeviceOption,
  EntityRegistryDisplayEntry,
  HassEntity,
  HomeAssistant,
  LitterboxCardConfig,
  LitterboxEntityOverrides,
  MappedLitterboxDevice,
  MappedLitterboxEntities,
  OperationalState,
  SupportedLanguage,
} from '../types';
import { isBinarySensorOn, isEntityAvailable } from '../utils/format';

interface CandidateEntity {
  entityId: string;
  domain: string;
  objectId: string;
  stateObj?: HassEntity;
  registry?: EntityRegistryDisplayEntry;
  friendlyName: string;
  translationKey: string;
  deviceClass: string;
  unit: string;
}

interface EntitySpec {
  key: keyof LitterboxEntityOverrides;
  domains: string[];
  translationKeys?: string[];
  idPatterns: RegExp[];
  namePatterns: RegExp[];
  excludePatterns?: RegExp[];
  isSettings?: boolean;
}

const ENTITY_SPECS: EntitySpec[] = [
  {
    key: 'running_status',
    domains: ['sensor'],
    idPatterns: [/(?:^|_)running_status$/, /(?:^|_)status$/, /(?:^|_)betriebsstatus$/],
    namePatterns: [/running\s*status/i, /betriebsstatus/i, /^status$/i],
    excludePatterns: [/clean_?mode/i, /problem/i, /fault/i],
  },
  {
    key: 'clean_mode',
    domains: ['sensor', 'select'],
    idPatterns: [/(?:^|_)clean_mode$/, /(?:^|_)reinigungsmodus$/, /(?:^|_)work_mode$/],
    namePatterns: [/clean\s*mode/i, /reinigungsmodus/i, /work\s*mode/i],
  },
  {
    key: 'cat_weight',
    domains: ['sensor'],
    idPatterns: [/(?:^|_)cat_weight$/, /(?:^|_)katzengewicht$/, /(?:^|_)weight$/],
    namePatterns: [/cat\s*weight/i, /katzengewicht/i, /\bweight\b/i, /gewicht/i],
    excludePatterns: [/no_?weight/i, /weight_?unit/i, /kein_?gewicht/i, /einheit/i],
  },
  {
    key: 'excretion_times_today',
    domains: ['sensor'],
    idPatterns: [
      /(?:^|_)excretion_times_today$/,
      /(?:^|_)excretion_times$/,
      /(?:^|_)times_today$/,
      /(?:^|_)besuche_heute$/,
    ],
    namePatterns: [/excretion\s*times/i, /times\s*today/i, /besuche\s*heute/i, /toiletteng/i],
    excludePatterns: [/excessive/i, /clean_?count/i],
  },
  {
    key: 'last_excretion_duration',
    domains: ['sensor'],
    idPatterns: [
      /(?:^|_)last_excretion_duration$/,
      /(?:^|_)excretion_duration$/,
      /(?:^|_)last_duration$/,
      /(?:^|_)letzte_dauer$/,
      /(?:^|_)dauer$/,
    ],
    namePatterns: [/excretion\s*duration/i, /last.*duration/i, /letzte.*dauer/i, /\bdauer\b/i],
    excludePatterns: [/delay/i, /verz/i],
  },
  {
    key: 'clean_count',
    domains: ['sensor'],
    idPatterns: [/(?:^|_)clean_count$/, /(?:^|_)reinigungsz(?:a|ae)hler$/, /(?:^|_)total_cleans$/],
    namePatterns: [/clean\s*count/i, /reinigungsz/i, /reinigungen/i],
    excludePatterns: [/excessive/i, /delay/i],
  },
  {
    key: 'garbage_box_full',
    domains: ['binary_sensor'],
    idPatterns: [
      /(?:^|_)garbage_box_full$/,
      /(?:^|_)waste_bin_full$/,
      /(?:^|_)bin_full$/,
      /(?:^|_)abfallbeh(?:a|ae)lter_voll$/,
      /(?:^|_)muell_voll$/,
    ],
    namePatterns: [/garbage\s*box\s*full/i, /waste\s*bin\s*full/i, /bin\s*full/i, /abfall.*voll/i],
  },
  {
    key: 'excessive_clean_times',
    domains: ['binary_sensor'],
    idPatterns: [
      /(?:^|_)excessive_clean_times$/,
      /(?:^|_)excessive_cleans?$/,
      /(?:^|_)zu_viele_reinigungen$/,
    ],
    namePatterns: [/excessive\s*clean/i, /zu\s*viele\s*reinig/i],
  },
  {
    key: 'cleaning',
    domains: ['binary_sensor'],
    idPatterns: [/(?:^|_)cleaning$/, /(?:^|_)reinigt$/, /(?:^|_)reinigung$/],
    namePatterns: [/^cleaning$/i, /\bcleaning\b/i, /\breinigt\b/i],
    excludePatterns: [/excessive/i, /delay/i, /mode/i, /count/i, /time/i],
  },
  {
    key: 'no_weight',
    domains: ['binary_sensor'],
    idPatterns: [/(?:^|_)no_weight$/, /(?:^|_)kein_gewicht$/],
    namePatterns: [/no\s*weight/i, /kein\s*gewicht/i],
  },
  {
    key: 'problem',
    domains: ['binary_sensor'],
    idPatterns: [/(?:^|_)problem$/, /(?:^|_)fault$/, /(?:^|_)stoerung$/, /(?:^|_)fehler$/],
    namePatterns: [/\bproblem\b/i, /\bfault\b/i, /störung/i, /fehler/i],
    excludePatterns: [/garbage/i, /excessive/i, /no_?weight/i, /bin_?full/i],
  },
  {
    key: 'clean',
    domains: ['button'],
    idPatterns: [/(?:^|_)clean$/, /(?:^|_)reinigen$/],
    namePatterns: [/^clean$/i, /\bclean\b/i, /\breinigen\b/i],
    excludePatterns: [/delay/i, /mode/i, /count/i, /excessive/i, /flatten/i, /empty/i],
  },
  {
    key: 'flatten',
    domains: ['button'],
    idPatterns: [/(?:^|_)flatten$/, /(?:^|_)smooth$/, /(?:^|_)gl(?:a|ae)tten$/, /(?:^|_)ebnen$/],
    namePatterns: [/flatten/i, /smooth/i, /glätten/i, /ebnen/i],
  },
  {
    key: 'empty',
    domains: ['button'],
    idPatterns: [/(?:^|_)empty$/, /(?:^|_)leeren$/, /(?:^|_)entleeren$/],
    namePatterns: [/^empty$/i, /\bempty\b/i, /\bleeren\b/i, /entleeren/i],
  },
  {
    key: 'factory_reset',
    domains: ['button'],
    translationKeys: ['factory_reset'],
    idPatterns: [/(?:^|_)factory_reset$/, /(?:^|_)werksreset$/],
    namePatterns: [/factory\s*reset/i, /werksreset/i, /werkseinstellung/i],
    isSettings: true,
  },
  {
    key: 'child_lock',
    domains: ['lock'],
    translationKeys: ['child_lock'],
    idPatterns: [/(?:^|_)child_lock$/, /(?:^|_)lock$/, /(?:^|_)kindersicherung$/],
    namePatterns: [/child\s*lock/i, /kindersicherung/i, /\block\b/i],
  },
  {
    key: 'delay_clean_time',
    domains: ['number'],
    idPatterns: [
      /(?:^|_)delay_clean_time$/,
      /(?:^|_)clean_delay$/,
      /(?:^|_)verz(?:o|oe)gerung$/,
    ],
    namePatterns: [/delay\s*clean/i, /clean\s*delay/i, /verzöger/i],
    isSettings: true,
  },
  {
    key: 'entry_height',
    domains: ['number'],
    idPatterns: [/(?:^|_)entry_height$/, /(?:^|_)einstiegsh(?:o|oe)he$/],
    namePatterns: [/entry\s*height/i, /einstiegshöhe/i],
    isSettings: true,
  },
  {
    key: 'kitten_mode',
    domains: ['switch'],
    idPatterns: [/(?:^|_)kitten_mode$/, /(?:^|_)kitten_modus$/, /(?:^|_)k(?:a|ae)tzchenmodus$/],
    namePatterns: [/kitten/i, /kätzchen/i],
    isSettings: true,
  },
  {
    key: 'entry_sensor',
    domains: ['switch'],
    idPatterns: [/(?:^|_)entry_sensor$/, /(?:^|_)einstiegssensor$/],
    namePatterns: [/entry\s*sensor/i, /einstiegssensor/i],
    isSettings: true,
  },
  {
    key: 'beep_sound',
    domains: ['switch'],
    idPatterns: [/(?:^|_)beep_sound$/, /(?:^|_)beep$/, /(?:^|_)signalton$/],
    namePatterns: [/beep/i, /signalton/i],
    isSettings: true,
  },
  {
    key: 'silent_mode',
    domains: ['switch'],
    idPatterns: [/(?:^|_)silent_mode$/, /(?:^|_)quiet_mode$/, /(?:^|_)ruhemodus$/],
    namePatterns: [/silent\s*mode/i, /quiet\s*mode/i, /ruhemodus/i],
    excludePatterns: [/start/i, /end/i, /ende/i],
    isSettings: true,
  },
  {
    key: 'silent_mode_start',
    domains: ['time'],
    idPatterns: [/(?:^|_)silent_mode_start$/, /(?:^|_)ruhemodus_start$/],
    namePatterns: [/silent.*start/i, /ruhemodus.*start/i],
    isSettings: true,
  },
  {
    key: 'silent_mode_end',
    domains: ['time'],
    idPatterns: [/(?:^|_)silent_mode_end$/, /(?:^|_)ruhemodus_end(?:e)?$/],
    namePatterns: [/silent.*end/i, /ruhemodus.*end/i],
    isSettings: true,
  },
  {
    key: 'weight_unit',
    domains: ['select'],
    idPatterns: [/(?:^|_)weight_unit$/, /(?:^|_)gewichtseinheit$/],
    namePatterns: [/weight\s*unit/i, /gewichtseinheit/i],
    isSettings: true,
  },
  {
    key: 'scale_calibration',
    domains: ['switch', 'button'],
    idPatterns: [
      /(?:^|_)scale_calibration$/,
      /(?:^|_)calibration$/,
      /(?:^|_)waage_kalibrieren$/,
      /(?:^|_)kalibrierung$/,
    ],
    namePatterns: [/scale\s*calibrat/i, /waage.*kalibr/i, /kalibrier/i],
    isSettings: true,
  },
];

const SETTINGS_KEYS = new Set<keyof LitterboxEntityOverrides>(
  ENTITY_SPECS.filter((s) => s.isSettings && s.key !== 'factory_reset').map((s) => s.key),
);

function getDomain(entityId: string): string {
  const idx = entityId.indexOf('.');
  return idx >= 0 ? entityId.slice(0, idx) : '';
}

function getObjectId(entityId: string): string {
  const idx = entityId.indexOf('.');
  return idx >= 0 ? entityId.slice(idx + 1) : entityId;
}

function getDeviceDisplayName(device: DeviceRegistryEntry): string {
  return (
    device.name_by_user?.trim() ||
    device.name?.trim() ||
    device.model?.trim() ||
    device.id
  );
}

function isLitterboxDevice(
  device: DeviceRegistryEntry,
  entityEntries: EntityRegistryDisplayEntry[],
): boolean {
  const haystack = [
    device.manufacturer ?? '',
    device.model ?? '',
    device.name ?? '',
    device.name_by_user ?? '',
    ...(device.identifiers ?? []).flat(),
  ]
    .join(' ')
    .toLowerCase();

  if (
    haystack.includes('thereye') ||
    haystack.includes('er-sc08') ||
    haystack.includes('er-cs08') ||
    haystack.includes('ersc08') ||
    haystack.includes('litter') ||
    haystack.includes('katzenklo')
  ) {
    return true;
  }

  const deviceEntities = entityEntries.filter((e) => e.device_id === device.id);
  let signatureHits = 0;
  for (const e of deviceEntities) {
    const id = getObjectId(e.entity_id).toLowerCase();
    if (
      /cat_weight|excretion_times_today|garbage_box_full|last_excretion_duration|running_status|kitten_mode|delay_clean_time/.test(
        id,
      )
    ) {
      signatureHits += 1;
    }
  }
  return signatureHits >= 2;
}

/**
 * Lists all devices in Home Assistant, flagging detected litter boxes first.
 */
export function getLitterboxDevices(
  hass: HomeAssistant | undefined,
): DiscoveredLitterboxDeviceOption[] {
  if (!hass?.devices) {
    return [];
  }
  const allEntities = Object.values(hass.entities ?? {});
  const options: DiscoveredLitterboxDeviceOption[] = Object.values(hass.devices).map(
    (device) => ({
      id: device.id,
      name: getDeviceDisplayName(device),
      manufacturer: device.manufacturer ?? undefined,
      model: device.model ?? undefined,
      isLitterbox: isLitterboxDevice(device, allEntities),
    }),
  );

  return options.sort((a, b) => {
    if (a.isLitterbox !== b.isLitterbox) {
      return a.isLitterbox ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

function scoreDevice(
  device: DeviceRegistryEntry,
  entityEntries: EntityRegistryDisplayEntry[],
): number {
  let score = 0;
  const hay = [
    device.manufacturer ?? '',
    device.model ?? '',
    device.name ?? '',
    device.name_by_user ?? '',
  ]
    .join(' ')
    .toLowerCase();

  if (hay.includes('thereye')) score += 50;
  if (hay.includes('er-sc08') || hay.includes('er-cs08') || hay.includes('ersc08')) {
    score += 40;
  }
  if (hay.includes('litter') || hay.includes('katzenklo')) score += 20;
  if ((device.identifiers ?? []).some(([domain]) => domain === 'tuya_local')) score += 15;

  for (const e of entityEntries) {
    if (e.device_id !== device.id) continue;
    const obj = getObjectId(e.entity_id).toLowerCase();
    if (
      /cat_weight|excretion_times_today|garbage_box_full|last_excretion_duration|running_status|kitten_mode|delay_clean_time|scale_calibration/.test(
        obj,
      )
    ) {
      score += 5;
    }
  }
  return score;
}

function buildCandidatesFromIds(
  hass: HomeAssistant,
  entityIds: Iterable<string>,
): CandidateEntity[] {
  const candidates: CandidateEntity[] = [];
  for (const entityId of entityIds) {
    const stateObj = hass.states[entityId];
    const registry = hass.entities?.[entityId];
    if (!stateObj && !registry) {
      continue;
    }
    candidates.push({
      entityId,
      domain: getDomain(entityId),
      objectId: getObjectId(entityId).toLowerCase(),
      stateObj,
      registry,
      friendlyName: String(
        stateObj?.attributes.friendly_name ??
          registry?.name ??
          registry?.original_name ??
          '',
      ),
      translationKey: String(registry?.translation_key ?? '').toLowerCase(),
      deviceClass: String(stateObj?.attributes.device_class ?? '').toLowerCase(),
      unit: String(stateObj?.attributes.unit_of_measurement ?? '').toLowerCase(),
    });
  }
  return candidates;
}

function matchCandidate(
  candidates: CandidateEntity[],
  spec: EntitySpec,
  usedIds: Set<string>,
): CandidateEntity | undefined {
  const domainMatches = candidates.filter(
    (c) => spec.domains.includes(c.domain) && !usedIds.has(c.entityId),
  );
  if (domainMatches.length === 0) {
    return undefined;
  }

  const notExcluded = domainMatches.filter((c) => {
    if (!spec.excludePatterns?.length) {
      return true;
    }
    return !spec.excludePatterns.some(
      (re) => re.test(c.objectId) || re.test(c.friendlyName),
    );
  });
  const pool = notExcluded.length > 0 ? notExcluded : domainMatches;

  if (spec.translationKeys?.length) {
    const byKey = pool.find((c) => spec.translationKeys?.includes(c.translationKey));
    if (byKey) {
      return byKey;
    }
  }

  for (const pattern of spec.idPatterns) {
    const match = pool.find((c) => pattern.test(c.objectId));
    if (match) {
      return match;
    }
  }

  for (const pattern of spec.namePatterns) {
    const match = pool.find((c) => pattern.test(c.friendlyName));
    if (match) {
      return match;
    }
  }

  return undefined;
}

/**
 * Discovers and maps all Thereye ER-SC08 entities for the card.
 * Priority: explicit `entities` overrides -> `device_id` -> `entity_prefix`
 * -> best matching Thereye / litterbox device -> fallback state scan.
 */
export function discoverLitterboxEntities(
  hass: HomeAssistant | undefined,
  config: LitterboxCardConfig,
): MappedLitterboxDevice {
  const emptyEntities: MappedLitterboxEntities = {};
  if (!hass) {
    return {
      deviceId: config.device_id,
      deviceName: config.title ?? 'ER-SC08',
      entities: emptyEntities,
      allEntityIds: [],
      settingsEntityCount: 0,
    };
  }

  const allRegistryEntries = Object.values(hass.entities ?? {});
  let targetDevice: DeviceRegistryEntry | undefined;
  let candidateIds: string[] = [];

  if (config.device_id && hass.devices?.[config.device_id]) {
    targetDevice = hass.devices[config.device_id];
    candidateIds = allRegistryEntries
      .filter((e) => e.device_id === targetDevice?.id)
      .map((e) => e.entity_id);
  } else if (config.entity_prefix?.trim()) {
    const prefix = config.entity_prefix.trim().toLowerCase().replace(/\.$/, '');
    candidateIds = Object.keys(hass.states).filter((id) => {
      const obj = getObjectId(id).toLowerCase();
      return obj === prefix || obj.startsWith(`${prefix}_`) || obj.includes(prefix);
    });
  } else if (hass.devices && Object.keys(hass.devices).length > 0) {
    const ranked = Object.values(hass.devices)
      .map((device) => ({ device, score: scoreDevice(device, allRegistryEntries) }))
      .filter((entry) => entry.score >= 20)
      .sort((a, b) => b.score - a.score);

    if (ranked.length > 0) {
      targetDevice = ranked[0].device;
      candidateIds = allRegistryEntries
        .filter((e) => e.device_id === targetDevice?.id)
        .map((e) => e.entity_id);
    }
  }

  // Fallback to scanning all states when registries are absent or no device matched
  if (candidateIds.length === 0) {
    const stateIds = Object.keys(hass.states);
    const hasSignature = stateIds.some((id) =>
      /cat_weight|excretion_times_today|garbage_box_full|last_excretion_duration|running_status|thereye|er_sc08|cat_litter_box/i.test(
        id,
      ),
    );
    if (hasSignature) {
      candidateIds = stateIds.filter((id) =>
        /cat_weight|excretion_times|excretion_duration|garbage_box|excessive_clean|cleaning|no_weight|problem|fault|factory_reset|clean|flatten|empty|child_lock|delay_clean|entry_height|kitten_mode|entry_sensor|beep_sound|silent_mode|weight_unit|scale_calibration|running_status|clean_mode|litter/i.test(
          id,
        ),
      );
    }
  }

  const candidates = buildCandidatesFromIds(hass, candidateIds);
  const usedIds = new Set<string>();
  const entities: MappedLitterboxEntities = {};
  const overrides = config.entities ?? {};

  // First apply manual overrides so they reserve their entity IDs
  for (const spec of ENTITY_SPECS) {
    const manualId = overrides[spec.key]?.trim();
    if (manualId) {
      entities[spec.key] = manualId;
      usedIds.add(manualId);
    }
  }

  // Then auto-match remaining keys
  for (const spec of ENTITY_SPECS) {
    if (entities[spec.key]) {
      continue;
    }
    const found = matchCandidate(candidates, spec, usedIds);
    if (found) {
      entities[spec.key] = found.entityId;
      usedIds.add(found.entityId);
    }
  }

  const allEntitySet = new Set<string>(candidateIds);
  for (const val of Object.values(entities)) {
    if (val) {
      allEntitySet.add(val);
    }
  }

  let settingsEntityCount = 0;
  for (const key of SETTINGS_KEYS) {
    if (entities[key]) {
      settingsEntityCount += 1;
    }
  }

  const deviceName =
    config.title?.trim() ||
    (targetDevice?.model?.trim() ? targetDevice.model.trim() : undefined) ||
    (targetDevice ? getDeviceDisplayName(targetDevice) : undefined) ||
    'ER-SC08';

  return {
    deviceId: targetDevice?.id ?? config.device_id,
    deviceName,
    manufacturer: targetDevice?.manufacturer ?? undefined,
    model: targetDevice?.model ?? undefined,
    swVersion: targetDevice?.sw_version ?? undefined,
    entities,
    allEntityIds: Array.from(allEntitySet),
    settingsEntityCount,
  };
}

/**
 * Evaluates active device alerts (waste bin full, hardware fault DP 22, excessive cleans, no weight).
 */
export function computeActiveAlerts(
  hass: HomeAssistant | undefined,
  mapped: MappedLitterboxDevice,
  lang: SupportedLanguage,
): ActiveAlert[] {
  if (!hass) {
    return [];
  }
  const alerts: ActiveAlert[] = [];

  if (mapped.entities.problem) {
    const entity = hass.states[mapped.entities.problem];
    if (isBinarySensorOn(entity)) {
      const rawDesc =
        typeof entity.attributes.description === 'string'
          ? entity.attributes.description
          : undefined;
      const faultCode = entity.attributes.fault_code;
      const translatedDesc = rawDesc
        ? translateFaultDescription(lang, rawDesc)
        : undefined;
      const label =
        translatedDesc && rawDesc?.toLowerCase() !== 'ok'
          ? translatedDesc
          : localize(lang, 'alert.problem');
      alerts.push({
        key: 'problem',
        entityId: mapped.entities.problem,
        severity: 'error',
        label,
        detail:
          faultCode !== undefined && faultCode !== null && faultCode !== 0
            ? `Code ${String(faultCode)}`
            : undefined,
        faultCode,
      });
    }
  }

  if (mapped.entities.garbage_box_full) {
    const entity = hass.states[mapped.entities.garbage_box_full];
    if (isBinarySensorOn(entity)) {
      alerts.push({
        key: 'garbage_box_full',
        entityId: mapped.entities.garbage_box_full,
        severity: 'warning',
        label: localize(lang, 'alert.garbage_box_full'),
        detail: localize(lang, 'alert.garbage_box_full_detail'),
      });
    }
  }

  if (mapped.entities.excessive_clean_times) {
    const entity = hass.states[mapped.entities.excessive_clean_times];
    if (isBinarySensorOn(entity)) {
      alerts.push({
        key: 'excessive_clean_times',
        entityId: mapped.entities.excessive_clean_times,
        severity: 'warning',
        label: localize(lang, 'alert.excessive_clean_times'),
      });
    }
  }

  if (mapped.entities.no_weight) {
    const entity = hass.states[mapped.entities.no_weight];
    if (isBinarySensorOn(entity)) {
      alerts.push({
        key: 'no_weight',
        entityId: mapped.entities.no_weight,
        severity: 'info',
        label: localize(lang, 'alert.no_weight'),
      });
    }
  }

  return alerts;
}

/**
 * Computes the coarse operational state used to drive SVG animations and badges.
 */
export function computeOperationalState(
  hass: HomeAssistant | undefined,
  mapped: MappedLitterboxDevice,
): OperationalState {
  if (!hass) {
    return 'offline';
  }

  const anyAvailable = mapped.allEntityIds.some((id) =>
    isEntityAvailable(hass.states[id]),
  );
  if (mapped.allEntityIds.length > 0 && !anyAvailable) {
    return 'offline';
  }

  const problemEntity = mapped.entities.problem
    ? hass.states[mapped.entities.problem]
    : undefined;
  if (isBinarySensorOn(problemEntity)) {
    return 'fault';
  }

  const statusEntity = mapped.entities.running_status
    ? hass.states[mapped.entities.running_status]
    : undefined;
  const rawStatus = isEntityAvailable(statusEntity)
    ? statusEntity.state.trim().toLowerCase()
    : '';

  if (/fault|error|störung|fehler/.test(rawStatus)) {
    return 'fault';
  }
  if (/empty|dump|leer/.test(rawStatus)) {
    return 'emptying';
  }
  if (/flatten|smooth|glätt/.test(rawStatus)) {
    return 'flattening';
  }
  const cleaningBinary = mapped.entities.cleaning
    ? hass.states[mapped.entities.cleaning]
    : undefined;
  if (isBinarySensorOn(cleaningBinary) || /clean|reinig/.test(rawStatus)) {
    return 'cleaning';
  }
  if (/cat_in|cat_inside|cat_enter|katze_im/.test(rawStatus)) {
    return 'cat_inside';
  }
  return 'standby';
}

export function isBinMisplaced(
  hass: HomeAssistant | undefined,
  mapped: MappedLitterboxDevice,
): boolean {
  if (!hass || !mapped.entities.problem) {
    return false;
  }
  const entity = hass.states[mapped.entities.problem];
  if (!isBinarySensorOn(entity)) {
    return false;
  }
  const desc = String(entity.attributes.description ?? '').toLowerCase();
  const code = Number(entity.attributes.fault_code ?? 0);
  return desc.includes('misplaced') || desc.includes('waste bin') || code === 8;
}
