import { LitElement, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { localize, translateFaultDescription } from '../localize';
import { settingsStyles } from '../styles/card.styles';
import type {
  HomeAssistant,
  LitterboxCardConfig,
  MappedLitterboxDevice,
  SupportedLanguage,
} from '../types';
import {
  formatIntegerMetric,
  isBinarySensorOn,
  isButtonAvailable,
  isEntityAvailable,
  isSwitchOn,
  parseNumericState,
  toHaTimeValue,
  toTimeInputValue,
} from '../utils/format';
import { fireEvent } from '../utils/state';

/**
 * Interactive settings modal panel for Thereye ER-SC08 configuration entities.
 */
@customElement('litterbox-settings-panel')
export class LitterboxSettingsPanel extends LitElement {
  static styles = [settingsStyles];

  @property({ attribute: false }) public hass?: HomeAssistant;
  @property({ attribute: false }) public mapped?: MappedLitterboxDevice;
  @property({ attribute: false }) public config?: LitterboxCardConfig;
  @property({ type: String }) public language: SupportedLanguage = 'en';

  @state() private _delayDraft?: number;
  @state() private _confirmCalibration = false;
  @state() private _confirmReset = false;

  private _onKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') {
      this._close();
    }
  };

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('keydown', this._onKeyDown);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('keydown', this._onKeyDown);
  }

  private _close(): void {
    this._confirmCalibration = false;
    this._confirmReset = false;
    this._delayDraft = undefined;
    fireEvent(this, 'close-settings');
  }

  private _t(key: string): string {
    return localize(this.language, key);
  }

  private async _call(
    domain: string,
    service: string,
    entityId: string,
    extra: Record<string, unknown> = {},
  ): Promise<void> {
    if (!this.hass) {
      return;
    }
    try {
      await this.hass.callService(domain, service, {
        entity_id: entityId,
        ...extra,
      });
      fireEvent(this, 'service-ok', { entityId, service });
    } catch {
      fireEvent(this, 'service-error', { message: this._t('settings.service_error') });
    }
  }

  private _renderSwitchRow(
    entityId: string | undefined,
    labelKey: string,
    descKey: string,
  ) {
    if (!entityId || !this.hass) {
      return nothing;
    }
    const entity = this.hass.states[entityId];
    const available = isEntityAvailable(entity);
    const checked = isSwitchOn(entity);

    return html`
      <div class="row">
        <div class="row-info">
          <span class="row-label">${this._t(labelKey)}</span>
          <span class="row-desc">${this._t(descKey)}</span>
        </div>
        <button
          class="switch"
          type="button"
          role="switch"
          aria-checked=${String(checked)}
          aria-label=${this._t(labelKey)}
          ?disabled=${!available}
          @click=${() =>
            this._call('switch', checked ? 'turn_off' : 'turn_on', entityId)}
        >
          <span class="switch-thumb"></span>
        </button>
      </div>
    `;
  }

  private _renderCleaningGroup() {
    const e = this.mapped?.entities;
    if (!e || !this.hass) return nothing;
    const hasAny =
      e.delay_clean_time || e.entry_height || e.kitten_mode || e.entry_sensor;
    if (!hasAny) return nothing;

    const delayEntity = e.delay_clean_time
      ? this.hass.states[e.delay_clean_time]
      : undefined;
    const delayMin = Number(delayEntity?.attributes.min ?? 1);
    const delayMax = Number(delayEntity?.attributes.max ?? 30);
    const delayCurrent = parseNumericState(delayEntity) ?? delayMin;
    const delayShown = this._delayDraft ?? delayCurrent;

    const heightEntity = e.entry_height ? this.hass.states[e.entry_height] : undefined;
    const heightMin = Number(heightEntity?.attributes.min ?? 0);
    const heightMax = Number(heightEntity?.attributes.max ?? 3);
    const heightCurrent = Math.round(parseNumericState(heightEntity) ?? 0);
    const heightLevels: number[] = [];
    for (let i = heightMin; i <= heightMax; i += 1) {
      heightLevels.push(i);
    }

    return html`
      <div class="group">
        <h3 class="group-title">${this._t('settings.group_cleaning')}</h3>

        ${e.delay_clean_time
          ? html`
              <div class="row-col">
                <div class="row">
                  <span class="row-label">${this._t('settings.delay_clean_time')}</span>
                  <span class="value-badge">
                    ${Math.round(delayShown)} ${this._t('settings.delay_unit')}
                  </span>
                </div>
                <input
                  type="range"
                  min=${String(delayMin)}
                  max=${String(delayMax)}
                  step="1"
                  .value=${String(Math.round(delayShown))}
                  aria-label=${this._t('settings.delay_clean_time')}
                  ?disabled=${!isEntityAvailable(delayEntity)}
                  @input=${(ev: Event) => {
                    const target = ev.currentTarget as HTMLInputElement;
                    this._delayDraft = Number(target.value);
                  }}
                  @change=${async (ev: Event) => {
                    const target = ev.currentTarget as HTMLInputElement;
                    const value = Number(target.value);
                    this._delayDraft = undefined;
                    await this._call('number', 'set_value', e.delay_clean_time!, {
                      value,
                    });
                  }}
                />
              </div>
            `
          : nothing}

        ${e.entry_height
          ? html`
              <div class="row">
                <span class="row-label">${this._t('settings.entry_height')}</span>
                <div class="segmented" role="group" aria-label=${this._t('settings.entry_height')}>
                  ${heightLevels.map(
                    (lvl) => html`
                      <button
                        type="button"
                        class="seg-btn ${heightCurrent === lvl ? 'active' : ''}"
                        ?disabled=${!isEntityAvailable(heightEntity)}
                        @click=${() =>
                          this._call('number', 'set_value', e.entry_height!, {
                            value: lvl,
                          })}
                      >
                        ${lvl}
                      </button>
                    `,
                  )}
                </div>
              </div>
            `
          : nothing}

        ${this._renderSwitchRow(
          e.kitten_mode,
          'settings.kitten_mode',
          'settings.kitten_mode_desc',
        )}
        ${this._renderSwitchRow(
          e.entry_sensor,
          'settings.entry_sensor',
          'settings.entry_sensor_desc',
        )}
      </div>
    `;
  }

  private _renderQuietGroup() {
    const e = this.mapped?.entities;
    if (!e || !this.hass) return nothing;
    const hasAny =
      e.silent_mode || e.silent_mode_start || e.silent_mode_end || e.beep_sound;
    if (!hasAny) return nothing;

    const startEntity = e.silent_mode_start
      ? this.hass.states[e.silent_mode_start]
      : undefined;
    const endEntity = e.silent_mode_end
      ? this.hass.states[e.silent_mode_end]
      : undefined;

    return html`
      <div class="group">
        <h3 class="group-title">${this._t('settings.group_quiet')}</h3>
        ${this._renderSwitchRow(
          e.silent_mode,
          'settings.silent_mode',
          'settings.silent_mode_desc',
        )}

        ${e.silent_mode_start || e.silent_mode_end
          ? html`
              <div class="time-row">
                ${e.silent_mode_start
                  ? html`
                      <div class="time-field">
                        <label for="lb-silent-start">
                          ${this._t('settings.silent_mode_start')}
                        </label>
                        <input
                          id="lb-silent-start"
                          type="time"
                          .value=${toTimeInputValue(startEntity?.state)}
                          ?disabled=${!isEntityAvailable(startEntity)}
                          @change=${(ev: Event) => {
                            const val = toHaTimeValue(
                              (ev.currentTarget as HTMLInputElement).value,
                            );
                            if (val) {
                              this._call('time', 'set_value', e.silent_mode_start!, {
                                time: val,
                              });
                            }
                          }}
                        />
                      </div>
                    `
                  : nothing}
                ${e.silent_mode_end
                  ? html`
                      <div class="time-field">
                        <label for="lb-silent-end">
                          ${this._t('settings.silent_mode_end')}
                        </label>
                        <input
                          id="lb-silent-end"
                          type="time"
                          .value=${toTimeInputValue(endEntity?.state)}
                          ?disabled=${!isEntityAvailable(endEntity)}
                          @change=${(ev: Event) => {
                            const val = toHaTimeValue(
                              (ev.currentTarget as HTMLInputElement).value,
                            );
                            if (val) {
                              this._call('time', 'set_value', e.silent_mode_end!, {
                                time: val,
                              });
                            }
                          }}
                        />
                      </div>
                    `
                  : nothing}
              </div>
            `
          : nothing}

        ${this._renderSwitchRow(
          e.beep_sound,
          'settings.beep_sound',
          'settings.beep_sound_desc',
        )}
      </div>
    `;
  }

  private _renderScaleGroup() {
    const e = this.mapped?.entities;
    if (!e || !this.hass) return nothing;
    if (!e.weight_unit && !e.scale_calibration) return nothing;

    const unitEntity = e.weight_unit ? this.hass.states[e.weight_unit] : undefined;
    const options = Array.isArray(unitEntity?.attributes.options) &&
      unitEntity.attributes.options.length > 0
      ? unitEntity.attributes.options.map(String)
      : ['kg', 'lb'];
    const currentUnit = isEntityAvailable(unitEntity) ? unitEntity.state : '';

    const calEntity = e.scale_calibration
      ? this.hass.states[e.scale_calibration]
      : undefined;
    const calDomain = e.scale_calibration?.split('.')[0] ?? 'switch';
    const confirmCal = this.config?.confirm_calibration !== false;

    const runCalibration = async (): Promise<void> => {
      this._confirmCalibration = false;
      if (calDomain === 'button') {
        await this._call('button', 'press', e.scale_calibration!);
      } else {
        await this._call('switch', 'turn_on', e.scale_calibration!);
      }
    };

    return html`
      <div class="group">
        <h3 class="group-title">${this._t('settings.group_scale')}</h3>

        ${e.weight_unit
          ? html`
              <div class="row">
                <span class="row-label">${this._t('settings.weight_unit')}</span>
                <div class="segmented" role="group" aria-label=${this._t('settings.weight_unit')}>
                  ${options.map(
                    (opt) => html`
                      <button
                        type="button"
                        class="seg-btn ${currentUnit === opt ? 'active' : ''}"
                        ?disabled=${!isEntityAvailable(unitEntity)}
                        @click=${() =>
                          this._call('select', 'select_option', e.weight_unit!, {
                            option: opt,
                          })}
                      >
                        ${opt}
                      </button>
                    `,
                  )}
                </div>
              </div>
            `
          : nothing}

        ${e.scale_calibration
          ? html`
              <div class="row">
                <div class="row-info">
                  <span class="row-label">${this._t('settings.scale_calibration')}</span>
                  <span class="row-desc">${this._t('settings.scale_calibration_desc')}</span>
                </div>
                <button
                  type="button"
                  class="pill-btn"
                  ?disabled=${!isButtonAvailable(calEntity)}
                  @click=${() => {
                    if (confirmCal) {
                      this._confirmCalibration = true;
                    } else {
                      void runCalibration();
                    }
                  }}
                >
                  ${this._t('settings.calibrate_btn')}
                </button>
              </div>
              ${this._confirmCalibration
                ? html`
                    <div class="inline-confirm">
                      <p>
                        <strong>${this._t('action.calibration_confirm_title')}</strong>
                        ${this._t('action.calibration_confirm_desc')}
                      </p>
                      <div class="inline-confirm-btns">
                        <button
                          type="button"
                          class="pill-btn"
                          @click=${() => {
                            this._confirmCalibration = false;
                          }}
                        >
                          ${this._t('card.cancel')}
                        </button>
                        <button
                          type="button"
                          class="pill-btn danger-solid"
                          @click=${() => runCalibration()}
                        >
                          ${this._t('action.calibration_confirm_btn')}
                        </button>
                      </div>
                    </div>
                  `
                : nothing}
            `
          : nothing}
      </div>
    `;
  }

  private _renderDiagnosticsGroup() {
    const e = this.mapped?.entities;
    if (!e || !this.hass) return nothing;
    const hasAny =
      e.clean_count ||
      e.problem ||
      e.garbage_box_full ||
      e.excessive_clean_times ||
      e.no_weight;
    if (!hasAny) return nothing;

    const problemEnt = e.problem ? this.hass.states[e.problem] : undefined;
    const problemOn = isBinarySensorOn(problemEnt);
    const problemLabel = problemOn
      ? translateFaultDescription(
          this.language,
          typeof problemEnt?.attributes.description === 'string'
            ? problemEnt.attributes.description
            : undefined,
        )
      : this._t('settings.status_normal');

    return html`
      <div class="group">
        <h3 class="group-title">${this._t('settings.group_diagnostics')}</h3>
        <div class="diag-list">
          ${e.clean_count
            ? html`
                <div class="diag-item">
                  <span>${this._t('settings.diag_clean_count')}</span>
                  <span class="diag-chip neutral">
                    ${formatIntegerMetric(this.hass.states[e.clean_count])}
                  </span>
                </div>
              `
            : nothing}
          ${e.problem
            ? html`
                <div class="diag-item">
                  <span>${this._t('settings.diag_problem')}</span>
                  <span class="diag-chip ${problemOn ? 'error' : 'ok'}">
                    ${problemLabel}
                  </span>
                </div>
              `
            : nothing}
          ${e.garbage_box_full
            ? html`
                <div class="diag-item">
                  <span>${this._t('settings.diag_bin_full')}</span>
                  <span
                    class="diag-chip ${isBinarySensorOn(this.hass.states[e.garbage_box_full])
                      ? 'warn'
                      : 'ok'}"
                  >
                    ${isBinarySensorOn(this.hass.states[e.garbage_box_full])
                      ? this._t('settings.status_full')
                      : this._t('settings.status_normal')}
                  </span>
                </div>
              `
            : nothing}
          ${e.excessive_clean_times
            ? html`
                <div class="diag-item">
                  <span>${this._t('settings.diag_excessive')}</span>
                  <span
                    class="diag-chip ${isBinarySensorOn(
                      this.hass.states[e.excessive_clean_times],
                    )
                      ? 'warn'
                      : 'ok'}"
                  >
                    ${isBinarySensorOn(this.hass.states[e.excessive_clean_times])
                      ? this._t('settings.status_detected')
                      : this._t('settings.status_normal')}
                  </span>
                </div>
              `
            : nothing}
          ${e.no_weight
            ? html`
                <div class="diag-item">
                  <span>${this._t('settings.diag_no_weight')}</span>
                  <span
                    class="diag-chip ${isBinarySensorOn(this.hass.states[e.no_weight])
                      ? 'warn'
                      : 'ok'}"
                  >
                    ${isBinarySensorOn(this.hass.states[e.no_weight])
                      ? this._t('settings.status_detected')
                      : this._t('settings.status_normal')}
                  </span>
                </div>
              `
            : nothing}
        </div>
      </div>
    `;
  }

  private _renderDangerGroup() {
    const resetId = this.mapped?.entities.factory_reset;
    if (!this.config?.show_factory_reset || !resetId) {
      return nothing;
    }

    return html`
      <div class="group">
        <h3 class="group-title">${this._t('settings.group_danger')}</h3>
        <div class="row">
          <span class="row-label">${this._t('action.factory_reset')}</span>
          <button
            type="button"
            class="pill-btn danger"
            ?disabled=${!isButtonAvailable(this.hass?.states[resetId])}
            @click=${() => {
              this._confirmReset = true;
            }}
          >
            ${this._t('settings.reset_btn')}
          </button>
        </div>
        ${this._confirmReset
          ? html`
              <div class="inline-confirm">
                <p>
                  <strong>${this._t('action.factory_reset_confirm_title')}</strong>
                  ${this._t('action.factory_reset_confirm_desc')}
                </p>
                <div class="inline-confirm-btns">
                  <button
                    type="button"
                    class="pill-btn"
                    @click=${() => {
                      this._confirmReset = false;
                    }}
                  >
                    ${this._t('card.cancel')}
                  </button>
                  <button
                    type="button"
                    class="pill-btn danger-solid"
                    @click=${async () => {
                      this._confirmReset = false;
                      await this._call('button', 'press', resetId);
                    }}
                  >
                    ${this._t('action.factory_reset_confirm_btn')}
                  </button>
                </div>
              </div>
            `
          : nothing}
      </div>
    `;
  }

  render() {
    const hasAnyGroup =
      (this.mapped?.settingsEntityCount ?? 0) > 0 ||
      Boolean(this.mapped?.entities.clean_count) ||
      Boolean(this.mapped?.entities.problem);

    return html`
      <div
        class="overlay"
        role="dialog"
        aria-modal="true"
        aria-label=${this._t('settings.title')}
        @click=${(ev: Event) => {
          if (ev.target === ev.currentTarget) {
            this._close();
          }
        }}
      >
        <div class="panel">
          <div class="panel-header">
            <h2 class="panel-title">${this._t('settings.title')}</h2>
            <button
              type="button"
              class="close-btn"
              aria-label=${this._t('card.close')}
              @click=${this._close}
            >
              ×
            </button>
          </div>
          <div class="panel-body">
            ${hasAnyGroup
              ? html`
                  ${this._renderCleaningGroup()}
                  ${this._renderQuietGroup()}
                  ${this._renderScaleGroup()}
                  ${this._renderDiagnosticsGroup()}
                  ${this._renderDangerGroup()}
                `
              : html`<div class="empty-settings">${this._t('settings.empty_state')}</div>`}
          </div>
        </div>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litterbox-settings-panel': LitterboxSettingsPanel;
  }
}
