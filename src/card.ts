import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import './components/activity-timeline';
import './components/litterbox-svg';
import './components/settings-panel';
import {
  computeActiveAlerts,
  computeOperationalState,
  discoverLitterboxEntities,
  getLitterboxDevices,
  isBinMisplaced,
} from './discovery/litterbox-mapper';
import { localize, resolveLanguage } from './localize';
import { cardStyles } from './styles/card.styles';
import type {
  ActiveAlert,
  HomeAssistant,
  LitterboxCardConfig,
  LovelaceGridOptions,
  MappedLitterboxDevice,
  OperationalState,
  SupportedLanguage,
  TimelineEntry,
} from './types';
import {
  formatIntegerMetric,
  formatStatusLabel,
  formatWeight,
  isBinarySensorOn,
  isButtonAvailable,
  isEntityAvailable,
  isLockLocked,
  normalizeTimelineEntries,
} from './utils/format';
import {
  fetchActivityTimeline,
  hasRelevantStateChanged,
  openMoreInfo,
} from './utils/state';

/**
 * Main Home Assistant Lovelace Custom Card for the Thereye ER-SC08 (`<litterbox-card>`).
 */
@customElement('litterbox-card')
export class LitterboxCard extends LitElement {
  static styles = [cardStyles];

  @property({ attribute: false }) public hass?: HomeAssistant;

  @state() private _config?: LitterboxCardConfig;
  @state() private _settingsOpen = false;
  @state() private _confirmEmpty = false;
  @state() private _sentAction: 'clean' | 'flatten' | 'empty' | null = null;
  @state() private _toast: { message: string; isError: boolean } | null = null;
  @state() private _timelineEntries: TimelineEntry[] = [];
  @state() private _timelineLoading = false;

  private _mapped?: MappedLitterboxDevice;
  private _trackedEntityIds: Set<string> = new Set();
  private _lastDiscoveryKey?: string;
  private _lastRegistryRef?: {
    entities: HomeAssistant['entities'];
    devices: HomeAssistant['devices'];
  };
  private _lastHistoryEntityId?: string;
  private _lastHistoryHours?: number;
  private _lastSeenStatusState?: string;
  private _lastSeenStatusChanged?: string;
  private _sentTimer?: ReturnType<typeof setTimeout>;
  private _toastTimer?: ReturnType<typeof setTimeout>;
  private _confirmTimer?: ReturnType<typeof setTimeout>;
  private _actionCooldownUntil = 0;

  public static getConfigElement(): HTMLElement {
    return document.createElement('litterbox-card-editor');
  }

  public static getStubConfig(hass?: HomeAssistant): LitterboxCardConfig {
    const first = getLitterboxDevices(hass).find((d) => d.isLitterbox);
    return {
      type: 'custom:litterbox-card',
      ...(first ? { device_id: first.id } : {}),
      theme: 'auto',
      language: 'auto',
      confirm_empty: true,
      confirm_calibration: true,
    };
  }

  public setConfig(config: LitterboxCardConfig): void {
    if (!config || typeof config !== 'object' || !config.type) {
      throw new Error('Invalid configuration: missing required "type" field.');
    }

    const normalized: LitterboxCardConfig = {
      ...config,
      theme:
        config.theme === 'light' || config.theme === 'dark' ? config.theme : 'auto',
      language:
        config.language === 'de' || config.language === 'en' ? config.language : 'auto',
      confirm_empty: config.confirm_empty ?? true,
      confirm_calibration: config.confirm_calibration ?? true,
      show_factory_reset: config.show_factory_reset ?? false,
      show_clean_count: config.show_clean_count ?? true,
      timeline_hours:
        typeof config.timeline_hours === 'number' && config.timeline_hours > 0
          ? config.timeline_hours
          : 24,
      timeline_limit:
        typeof config.timeline_limit === 'number' && config.timeline_limit > 0
          ? config.timeline_limit
          : 6,
      control_debounce_ms:
        typeof config.control_debounce_ms === 'number'
          ? config.control_debounce_ms
          : 500,
      sections: {
        header: config.sections?.header ?? true,
        status_row: config.sections?.status_row ?? true,
        hero: config.sections?.hero ?? true,
        actions: config.sections?.actions ?? true,
        daily_record: config.sections?.daily_record ?? true,
        timeline: config.sections?.timeline ?? true,
        alerts: config.sections?.alerts ?? true,
      },
    };

    const discoveryKey = JSON.stringify({
      device_id: normalized.device_id ?? '',
      entity_prefix: normalized.entity_prefix ?? '',
      title: normalized.title ?? '',
      entities: normalized.entities ?? null,
    });

    this._config = normalized;
    if (discoveryKey !== this._lastDiscoveryKey) {
      this._lastDiscoveryKey = discoveryKey;
      this._lastHistoryEntityId = undefined;
      this._refreshMapping();
    }
    this._syncThemeAttribute();
  }

  public getCardSize(): number {
    return 8;
  }

  public getGridOptions(): LovelaceGridOptions {
    return {
      columns: 12,
      min_columns: 4,
      max_columns: 12,
      rows: 'auto',
      min_rows: 6,
    };
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._sentTimer) clearTimeout(this._sentTimer);
    if (this._toastTimer) clearTimeout(this._toastTimer);
    if (this._confirmTimer) clearTimeout(this._confirmTimer);
  }

  protected shouldUpdate(changedProps: PropertyValues): boolean {
    if (changedProps.has('hass')) {
      const oldHass = changedProps.get('hass') as HomeAssistant | undefined;
      const registryChanged =
        !this._mapped ||
        this._trackedEntityIds.size === 0 ||
        this._lastRegistryRef?.entities !== this.hass?.entities ||
        this._lastRegistryRef?.devices !== this.hass?.devices;
      if (registryChanged) {
        this._refreshMapping();
        return true;
      }
      if (
        changedProps.has('_config') ||
        changedProps.has('_settingsOpen') ||
        changedProps.has('_confirmEmpty') ||
        changedProps.has('_sentAction') ||
        changedProps.has('_toast') ||
        changedProps.has('_timelineEntries') ||
        changedProps.has('_timelineLoading')
      ) {
        return true;
      }
      return hasRelevantStateChanged(oldHass, this.hass, this._trackedEntityIds);
    }
    return true;
  }

  protected updated(changedProps: PropertyValues): void {
    super.updated(changedProps);
    if (changedProps.has('hass') || changedProps.has('_config')) {
      this._syncThemeAttribute();
      this._syncTimeline();
    }
  }

  private _refreshMapping(): void {
    if (!this._config) {
      return;
    }
    this._mapped = discoverLitterboxEntities(this.hass, this._config);
    this._trackedEntityIds = new Set(this._mapped.allEntityIds);
    this._lastRegistryRef = this.hass
      ? { entities: this.hass.entities, devices: this.hass.devices }
      : undefined;
  }

  private _syncThemeAttribute(): void {
    const mode = this._config?.theme ?? 'auto';
    let resolved: 'light' | 'dark' = 'light';
    if (mode === 'dark') {
      resolved = 'dark';
    } else if (mode === 'light') {
      resolved = 'light';
    } else if (this.hass?.themes?.darkMode) {
      resolved = 'dark';
    } else if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      resolved = 'dark';
    }
    this.setAttribute('data-theme', resolved);
  }

  private _syncTimeline(): void {
    if (!this._config?.sections?.timeline || !this.hass) {
      return;
    }
    const statusId = this._mapped?.entities.running_status;
    if (!statusId) {
      this._timelineEntries = [];
      this._lastHistoryEntityId = undefined;
      return;
    }

    const hours = this._config.timeline_hours ?? 24;
    if (this._lastHistoryEntityId !== statusId || this._lastHistoryHours !== hours) {
      this._lastHistoryEntityId = statusId;
      this._lastHistoryHours = hours;
      const statusEntity = this.hass.states[statusId];
      this._lastSeenStatusState = statusEntity?.state;
      this._lastSeenStatusChanged = statusEntity?.last_changed;
      void this._loadTimeline(statusId, hours);
      return;
    }

    // Append live state transition locally without re-fetching full history
    const statusEntity = this.hass.states[statusId];
    if (
      statusEntity &&
      (statusEntity.state !== this._lastSeenStatusState ||
        statusEntity.last_changed !== this._lastSeenStatusChanged)
    ) {
      this._lastSeenStatusState = statusEntity.state;
      this._lastSeenStatusChanged = statusEntity.last_changed;
      if (isEntityAvailable(statusEntity)) {
        const iso =
          statusEntity.last_changed ||
          statusEntity.last_updated ||
          new Date().toISOString();
        const epochMs = Date.parse(iso);
        this._timelineEntries = normalizeTimelineEntries([
          ...this._timelineEntries,
          { state: statusEntity.state, timestamp: iso, epochMs },
        ]);
      }
    }
  }

  private async _loadTimeline(entityId: string, hours: number): Promise<void> {
    if (!this.hass) {
      return;
    }
    await Promise.resolve();
    if (this._lastHistoryEntityId !== entityId) {
      return;
    }
    this._timelineLoading = true;
    try {
      const entries = await fetchActivityTimeline(this.hass, entityId, hours);
      if (this._lastHistoryEntityId === entityId) {
        this._timelineEntries = entries;
      }
    } finally {
      this._timelineLoading = false;
    }
  }

  private _lang(): SupportedLanguage {
    return resolveLanguage(this._config?.language, this.hass);
  }

  private _t(key: string): string {
    return localize(this._lang(), key);
  }

  private _showToast(message: string, isError = false): void {
    this._toast = { message, isError };
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this._toast = null;
    }, 2600);
  }

  private _markActionSent(action: 'clean' | 'flatten' | 'empty'): void {
    this._sentAction = action;
    if (this._sentTimer) clearTimeout(this._sentTimer);
    this._sentTimer = setTimeout(() => {
      this._sentAction = null;
    }, 1500);
  }

  private _isDebounced(): boolean {
    const now = Date.now();
    const wait = this._config?.control_debounce_ms ?? 500;
    if (now < this._actionCooldownUntil) {
      return true;
    }
    this._actionCooldownUntil = now + wait;
    return false;
  }

  private async _pressAction(action: 'clean' | 'flatten' | 'empty'): Promise<void> {
    const entityId = this._mapped?.entities[action];
    if (!this.hass || !entityId || this._isDebounced()) {
      return;
    }
    if (action === 'empty' && this._config?.confirm_empty !== false && !this._confirmEmpty) {
      this._confirmEmpty = true;
      if (this._confirmTimer) clearTimeout(this._confirmTimer);
      this._confirmTimer = setTimeout(() => {
        this._confirmEmpty = false;
      }, 12000);
      return;
    }

    this._confirmEmpty = false;
    try {
      await this.hass.callService('button', 'press', { entity_id: entityId });
      this._markActionSent(action);
      this._showToast(this._t('action.started'));
    } catch {
      this._showToast(this._t('settings.service_error'), true);
    }
  }

  private async _toggleLock(): Promise<void> {
    const entityId = this._mapped?.entities.child_lock;
    if (!this.hass || !entityId || this._isDebounced()) {
      return;
    }
    const locked = isLockLocked(this.hass.states[entityId]);
    try {
      await this.hass.callService('lock', locked ? 'unlock' : 'lock', {
        entity_id: entityId,
      });
    } catch {
      this._showToast(this._t('settings.service_error'), true);
    }
  }

  private _renderHealthBadge(
    opState: OperationalState,
    alerts: ActiveAlert[],
    binFull: boolean,
    binMisplaced: boolean,
  ) {
    let tone = 'ok';
    let label = this._t('badge.ok');
    let targetId = this._mapped?.entities.problem ?? this._mapped?.entities.garbage_box_full;

    const faultAlert = alerts.find((a) => a.key === 'problem');
    if (opState === 'offline') {
      tone = 'offline';
      label = this._t('badge.offline');
    } else if (faultAlert) {
      tone = 'error';
      label = binMisplaced ? this._t('badge.bin_misplaced') : this._t('badge.fault');
      targetId = faultAlert.entityId;
    } else if (binFull) {
      tone = 'warning';
      label = this._t('badge.bin_full');
      targetId = this._mapped?.entities.garbage_box_full;
    } else if (alerts.length > 0) {
      tone = 'warning';
      label = this._t('badge.warning');
      targetId = alerts[0].entityId;
    } else if (opState === 'cat_inside') {
      tone = 'cat';
      label = this._t('badge.cat_inside');
      targetId = this._mapped?.entities.running_status;
    } else if (
      opState === 'cleaning' ||
      opState === 'flattening' ||
      opState === 'emptying'
    ) {
      tone = 'cleaning';
      label = this._t('badge.cleaning');
      targetId = this._mapped?.entities.running_status;
    }

    const icon =
      tone === 'error'
        ? html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>`
        : tone === 'warning'
          ? html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <line x1="12" y1="11" x2="12" y2="15" />
              <line x1="12" y1="18" x2="12.01" y2="18" />
            </svg>`
          : tone === 'cat'
            ? html`<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="7.5" cy="9.5" r="2" />
                <circle cx="12" cy="7.5" r="2" />
                <circle cx="16.5" cy="9.5" r="2" />
                <path d="M12 11.5c-3 0-5.5 2.4-5.5 4.8 0 1.6 1.3 2.7 3 2.7.9 0 1.7-.4 2.5-.4s1.6.4 2.5.4c1.7 0 3-1.1 3-2.7 0-2.4-2.5-4.8-5.5-4.8z" />
              </svg>`
            : tone === 'cleaning'
              ? html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 3v3" />
                  <path d="M12 18v3" />
                  <path d="m4.93 4.93 2.12 2.12" />
                  <path d="m16.95 16.95 2.12 2.12" />
                  <path d="M3 12h3" />
                  <path d="M18 12h3" />
                  <path d="m4.93 19.07 2.12-2.12" />
                  <path d="m16.95 7.05 2.12-2.12" />
                </svg>`
              : html`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>`;

    return html`
      <button
        type="button"
        class="health-badge-wrap"
        title=${label}
        aria-label=${label}
        @click=${() => openMoreInfo(this, targetId)}
      >
        <span class="health-circle ${tone}">${icon}</span>
        <span class="health-label">${label}</span>
      </button>
    `;
  }

  private _renderActionBar(opState: OperationalState) {
    const e = this._mapped?.entities;
    const cleanEnt = e?.clean ? this.hass?.states[e.clean] : undefined;
    const flattenEnt = e?.flatten ? this.hass?.states[e.flatten] : undefined;
    const emptyEnt = e?.empty ? this.hass?.states[e.empty] : undefined;

    const canClean = Boolean(e?.clean && isButtonAvailable(cleanEnt));
    const canFlatten = Boolean(e?.flatten && isButtonAvailable(flattenEnt));
    const canEmpty = Boolean(e?.empty && isButtonAvailable(emptyEnt));

    return html`
      <div class="actions-panel" role="group" aria-label="Actions">
        <button
          type="button"
          class="action-btn ${opState === 'cleaning' ? 'is-active' : ''} ${this._sentAction === 'clean' ? 'is-sent' : ''}"
          ?disabled=${!canClean}
          @click=${() => this._pressAction('clean')}
        >
          <span class="action-ring">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M10.5 4h3v5h-3z" />
              <path d="M6 9h12l1 5H5z" />
              <path d="M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5" />
              <line x1="9" y1="16" x2="9" y2="20" />
              <line x1="12" y1="16" x2="12" y2="20" />
              <line x1="15" y1="16" x2="15" y2="20" />
            </svg>
          </span>
          <span class="action-btn-label">${this._t('action.clean')}</span>
        </button>

        <button
          type="button"
          class="action-btn ${opState === 'flattening' ? 'is-active' : ''} ${this._sentAction === 'flatten' ? 'is-sent' : ''}"
          ?disabled=${!canFlatten}
          @click=${() => this._pressAction('flatten')}
        >
          <span class="action-ring">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="6" y1="7" x2="18" y2="7" />
              <path d="M4 17c3-1 4.5-6 8-6s5 5 8 6" />
              <path d="M5 18h14" />
              <circle cx="9.5" cy="15.5" r="0.7" fill="currentColor" stroke="none" />
              <circle cx="13" cy="14.2" r="0.7" fill="currentColor" stroke="none" />
              <circle cx="14.8" cy="16" r="0.7" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span class="action-btn-label">${this._t('action.flatten')}</span>
        </button>

        <button
          type="button"
          class="action-btn ${opState === 'emptying' ? 'is-active' : ''} ${this._confirmEmpty ? 'is-danger' : ''} ${this._sentAction === 'empty' ? 'is-sent' : ''}"
          ?disabled=${!canEmpty}
          @click=${() => this._pressAction('empty')}
        >
          <span class="action-ring">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="4 7 20 7" />
              <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              <path d="M6 7l1 13a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 20l1-13" />
              <line x1="10" y1="11" x2="10" y2="17" />
              <line x1="14" y1="11" x2="14" y2="17" />
            </svg>
          </span>
          <span class="action-btn-label">${this._t('action.empty')}</span>
        </button>
      </div>
    `;
  }

  private _renderDailyRecord() {
    const e = this._mapped?.entities;
    const weightEnt = e?.cat_weight ? this.hass?.states[e.cat_weight] : undefined;
    const weightReg = e?.cat_weight ? this.hass?.entities?.[e.cat_weight] : undefined;
    const timesEnt = e?.excretion_times_today
      ? this.hass?.states[e.excretion_times_today]
      : undefined;
    const durEnt = e?.last_excretion_duration
      ? this.hass?.states[e.last_excretion_duration]
      : undefined;
    const cleanCountEnt = e?.clean_count
      ? this.hass?.states[e.clean_count]
      : undefined;

    const weightUnit = String(weightEnt?.attributes.unit_of_measurement ?? 'kg');
    const durUnit = String(
      durEnt?.attributes.unit_of_measurement ?? this._t('daily.unit_s'),
    );

    return html`
      <section class="section-card" aria-label=${this._t('daily.title')}>
        <div class="section-header">
          <h3 class="section-title">${this._t('daily.title')}</h3>
          ${this._config?.show_clean_count && e?.clean_count
            ? html`
                <button
                  type="button"
                  class="count-pill"
                  @click=${() => openMoreInfo(this, e.clean_count)}
                >
                  ${this._t('daily.clean_count')}:
                  ${formatIntegerMetric(cleanCountEnt)}
                </button>
              `
            : nothing}
        </div>
        <div class="daily-grid">
          <button
            type="button"
            class="metric-btn"
            @click=${() => openMoreInfo(this, e?.cat_weight)}
          >
            <span class="metric-label">${this._t('daily.cat_weight')}</span>
            <span class="metric-value">
              ${formatWeight(weightEnt, weightReg?.display_precision)}
            </span>
            <span class="metric-unit">${weightUnit}</span>
          </button>

          <button
            type="button"
            class="metric-btn"
            @click=${() => openMoreInfo(this, e?.excretion_times_today)}
          >
            <span class="metric-label">${this._t('daily.times')}</span>
            <span class="metric-value">${formatIntegerMetric(timesEnt)}</span>
            <span class="metric-unit">${this._t('daily.unit_times')}</span>
          </button>

          <button
            type="button"
            class="metric-btn"
            @click=${() => openMoreInfo(this, e?.last_excretion_duration)}
          >
            <span class="metric-label">${this._t('daily.duration')}</span>
            <span class="metric-value">${formatIntegerMetric(durEnt)}</span>
            <span class="metric-unit">${durUnit}</span>
          </button>
        </div>
      </section>
    `;
  }

  render() {
    if (!this._config) {
      return nothing;
    }

    const lang = this._lang();
    const mapped = this._mapped;
    const sec = this._config.sections ?? {};
    const title = this._config.title?.trim() || mapped?.deviceName || this._t('card.default_title');

    if (!mapped || mapped.allEntityIds.length === 0) {
      return html`
        <ha-card class="card-root">
          ${sec.header
            ? html`<div class="card-header"><h2 class="card-title">${title}</h2></div>`
            : nothing}
          <div class="empty-box">
            <h3>${this._t('card.no_device_title')}</h3>
            <p>${this._t('card.no_device_desc')}</p>
          </div>
        </ha-card>
      `;
    }

    const e = mapped.entities;
    const statusEnt = e.running_status ? this.hass?.states[e.running_status] : undefined;
    const modeEnt = e.clean_mode ? this.hass?.states[e.clean_mode] : undefined;
    const lockEnt = e.child_lock ? this.hass?.states[e.child_lock] : undefined;
    const locked = isLockLocked(lockEnt);
    const lockAvailable = Boolean(e.child_lock && isEntityAvailable(lockEnt));

    const alerts = computeActiveAlerts(this.hass, mapped, lang);
    const opState = computeOperationalState(this.hass, mapped);
    const binFull = isBinarySensorOn(
      e.garbage_box_full ? this.hass?.states[e.garbage_box_full] : undefined,
    );
    const binMisplaced = isBinMisplaced(this.hass, mapped);
    const hasFault = isBinarySensorOn(e.problem ? this.hass?.states[e.problem] : undefined);

    const runningLabel = statusEnt
      ? formatStatusLabel(statusEnt.state, lang, { capitalize: true })
      : formatStatusLabel(opState, lang, { capitalize: true });
    const modeLabel = modeEnt
      ? formatStatusLabel(modeEnt.state, lang, { capitalize: true })
      : '—';

    return html`
      <ha-card class="card-root">
        ${sec.header
          ? html`
              <header class="card-header">
                <h2 class="card-title">${title}</h2>
              </header>
            `
          : nothing}

        ${sec.status_row
          ? html`
              <div class="status-row">
                <button
                  type="button"
                  class="status-chip running ${opState === 'fault' ? 'is-fault' : opState === 'cat_inside' ? 'is-cat' : ''}"
                  @click=${() => openMoreInfo(this, e.running_status)}
                >
                  ${runningLabel}
                </button>
                ${e.clean_mode
                  ? html`
                      <button
                        type="button"
                        class="status-chip mode"
                        @click=${() => openMoreInfo(this, e.clean_mode)}
                      >
                        ${modeLabel}
                      </button>
                    `
                  : nothing}
              </div>
            `
          : nothing}

        ${sec.alerts && alerts.length > 0
          ? html`
              <div class="alerts-stack" role="alert">
                ${alerts.map(
                  (alert) => html`
                    <button
                      type="button"
                      class="alert-banner ${alert.severity}"
                      @click=${() => openMoreInfo(this, alert.entityId)}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="8" x2="12" y2="12" />
                        <line x1="12" y1="16" x2="12.01" y2="16" />
                      </svg>
                      <span class="alert-text">
                        <span class="alert-label">${alert.label}</span>
                        ${alert.detail
                          ? html`<span class="alert-detail">${alert.detail}</span>`
                          : nothing}
                      </span>
                    </button>
                  `,
                )}
              </div>
            `
          : nothing}

        ${sec.hero
          ? html`
              <div class="hero-grid">
                <div class="hero-illustration">
                  <litterbox-svg
                    .state=${opState}
                    .binFull=${binFull}
                    .binMisplaced=${binMisplaced}
                    .hasFault=${hasFault}
                    .ariaLabel=${title}
                    @drum-click=${() => openMoreInfo(this, e.running_status)}
                    @bin-click=${() =>
                      openMoreInfo(
                        this,
                        binMisplaced
                          ? e.problem ?? e.garbage_box_full
                          : e.garbage_box_full ?? e.problem,
                      )}
                  ></litterbox-svg>
                </div>

                <div class="hero-rail">
                  ${this._renderHealthBadge(opState, alerts, binFull, binMisplaced)}

                  <button
                    type="button"
                    class="rail-tile ${locked ? 'active' : ''}"
                    ?disabled=${!lockAvailable}
                    aria-pressed=${String(locked)}
                    aria-label=${this._t('tile.lock_aria')}
                    @click=${this._toggleLock}
                  >
                    ${locked
                      ? html`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <rect x="4" y="11" width="16" height="10" rx="2" />
                          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                        </svg>`
                      : html`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <rect x="4" y="11" width="16" height="10" rx="2" />
                          <path d="M8 11V7a4 4 0 0 1 7.7-1.4" />
                        </svg>`}
                    <span class="rail-tile-label">
                      ${locked ? this._t('tile.lock') : this._t('tile.unlock')}
                    </span>
                  </button>

                  <button
                    type="button"
                    class="rail-tile ${this._settingsOpen ? 'active-blue' : ''}"
                    aria-label=${this._t('tile.setting_aria')}
                    @click=${() => {
                      this._settingsOpen = true;
                    }}
                  >
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.41 1.1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                    <span class="rail-tile-label">${this._t('tile.setting')}</span>
                  </button>
                </div>
              </div>
            `
          : nothing}

        ${sec.actions ? this._renderActionBar(opState) : nothing}

        ${this._confirmEmpty
          ? html`
              <div class="confirm-bar" role="alertdialog" aria-label=${this._t('action.empty_confirm_title')}>
                <div class="confirm-copy">
                  <span class="confirm-title">${this._t('action.empty_confirm_title')}</span>
                  <span class="confirm-desc">${this._t('action.empty_confirm_desc')}</span>
                </div>
                <div class="confirm-actions">
                  <button
                    type="button"
                    class="btn"
                    @click=${() => {
                      this._confirmEmpty = false;
                      if (this._confirmTimer) clearTimeout(this._confirmTimer);
                    }}
                  >
                    ${this._t('card.cancel')}
                  </button>
                  <button
                    type="button"
                    class="btn danger"
                    @click=${() => this._pressAction('empty')}
                  >
                    ${this._t('action.empty_confirm_btn')}
                  </button>
                </div>
              </div>
            `
          : nothing}

        ${sec.daily_record ? this._renderDailyRecord() : nothing}

        ${sec.timeline
          ? html`
              <litterbox-activity-timeline
                .entries=${this._timelineEntries}
                .loading=${this._timelineLoading}
                .hasSensor=${Boolean(e.running_status)}
                .limit=${this._config.timeline_limit ?? 6}
                .language=${lang}
                @refresh-timeline=${() => {
                  if (e.running_status) {
                    void this._loadTimeline(
                      e.running_status,
                      this._config?.timeline_hours ?? 24,
                    );
                  }
                }}
              ></litterbox-activity-timeline>
            `
          : nothing}

        ${this._settingsOpen
          ? html`
              <litterbox-settings-panel
                .hass=${this.hass}
                .mapped=${mapped}
                .config=${this._config}
                .language=${lang}
                @close-settings=${() => {
                  this._settingsOpen = false;
                }}
                @service-ok=${() => this._showToast(this._t('action.started'))}
                @service-error=${(ev: CustomEvent<{ message: string }>) =>
                  this._showToast(ev.detail.message, true)}
              ></litterbox-settings-panel>
            `
          : nothing}

        ${this._toast
          ? html`<div class="toast-bar ${this._toast.isError ? 'error' : ''}">
              ${this._toast.message}
            </div>`
          : nothing}
      </ha-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litterbox-card': LitterboxCard;
  }
}
