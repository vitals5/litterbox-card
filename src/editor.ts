import { LitElement, html } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { getLitterboxDevices } from './discovery/litterbox-mapper';
import { localize, resolveLanguage } from './localize';
import { editorStyles } from './styles/card.styles';
import type {
  HomeAssistant,
  LanguageConfig,
  LitterboxCardConfig,
  LitterboxEntityOverrides,
  LitterboxSectionConfig,
  SupportedLanguage,
  ThemeMode,
} from './types';
import { fireEvent } from './utils/state';

const OVERRIDE_FIELDS: Array<{
  key: keyof LitterboxEntityOverrides;
  labelKey: string;
}> = [
  { key: 'running_status', labelKey: 'editor.override_running_status' },
  { key: 'clean_mode', labelKey: 'editor.override_clean_mode' },
  { key: 'cat_weight', labelKey: 'editor.override_cat_weight' },
  { key: 'excretion_times_today', labelKey: 'editor.override_excretion_times_today' },
  { key: 'last_excretion_duration', labelKey: 'editor.override_last_excretion_duration' },
  { key: 'clean_count', labelKey: 'editor.override_clean_count' },
  { key: 'garbage_box_full', labelKey: 'editor.override_garbage_box_full' },
  { key: 'excessive_clean_times', labelKey: 'editor.override_excessive_clean_times' },
  { key: 'cleaning', labelKey: 'editor.override_cleaning' },
  { key: 'no_weight', labelKey: 'editor.override_no_weight' },
  { key: 'problem', labelKey: 'editor.override_problem' },
  { key: 'clean', labelKey: 'editor.override_clean' },
  { key: 'flatten', labelKey: 'editor.override_flatten' },
  { key: 'empty', labelKey: 'editor.override_empty' },
  { key: 'child_lock', labelKey: 'editor.override_child_lock' },
  { key: 'delay_clean_time', labelKey: 'editor.override_delay_clean_time' },
  { key: 'entry_height', labelKey: 'editor.override_entry_height' },
  { key: 'kitten_mode', labelKey: 'editor.override_kitten_mode' },
  { key: 'entry_sensor', labelKey: 'editor.override_entry_sensor' },
  { key: 'beep_sound', labelKey: 'editor.override_beep_sound' },
  { key: 'silent_mode', labelKey: 'editor.override_silent_mode' },
  { key: 'silent_mode_start', labelKey: 'editor.override_silent_mode_start' },
  { key: 'silent_mode_end', labelKey: 'editor.override_silent_mode_end' },
  { key: 'weight_unit', labelKey: 'editor.override_weight_unit' },
  { key: 'scale_calibration', labelKey: 'editor.override_scale_calibration' },
  { key: 'factory_reset', labelKey: 'editor.override_factory_reset' },
];

const SECTION_FIELDS: Array<{
  key: keyof LitterboxSectionConfig;
  labelKey: string;
}> = [
  { key: 'header', labelKey: 'editor.sec_header' },
  { key: 'status_row', labelKey: 'editor.sec_status_row' },
  { key: 'alerts', labelKey: 'editor.sec_alerts' },
  { key: 'hero', labelKey: 'editor.sec_hero' },
  { key: 'actions', labelKey: 'editor.sec_actions' },
  { key: 'daily_record', labelKey: 'editor.sec_daily_record' },
  { key: 'timeline', labelKey: 'editor.sec_timeline' },
];

/**
 * Visual Lovelace UI configuration editor (`<litterbox-card-editor>`).
 */
@customElement('litterbox-card-editor')
export class LitterboxCardEditor extends LitElement {
  static styles = [editorStyles];

  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config: LitterboxCardConfig = {
    type: 'custom:litterbox-card',
  };
  @state() private _showAllDevices = false;

  private _lastConfigJson = '';

  public setConfig(config: LitterboxCardConfig): void {
    const serialized = JSON.stringify(config);
    if (serialized === this._lastConfigJson) {
      return;
    }
    this._lastConfigJson = serialized;
    this._config = {
      ...config,
      sections: config.sections ? { ...config.sections } : undefined,
      entities: config.entities ? { ...config.entities } : undefined,
    };
  }

  private _lang(): SupportedLanguage {
    return resolveLanguage(this._config.language, this.hass);
  }

  private _t(key: string): string {
    return localize(this._lang(), key);
  }

  private _emitConfig(next: LitterboxCardConfig): void {
    this._config = next;
    this._lastConfigJson = JSON.stringify(next);
    fireEvent(this, 'config-changed', { config: next });
  }

  private _updateField<K extends keyof LitterboxCardConfig>(
    key: K,
    value: LitterboxCardConfig[K],
  ): void {
    const next: LitterboxCardConfig = { ...this._config };
    if (value === undefined || value === '') {
      delete next[key];
    } else {
      next[key] = value;
    }
    this._emitConfig(next);
  }

  private _updateSection(key: keyof LitterboxSectionConfig, enabled: boolean): void {
    const nextSections: LitterboxSectionConfig = {
      ...(this._config.sections ?? {}),
      [key]: enabled,
    };
    this._emitConfig({ ...this._config, sections: nextSections });
  }

  private _updateOverride(key: keyof LitterboxEntityOverrides, value: string): void {
    const nextEntities: LitterboxEntityOverrides = {
      ...(this._config.entities ?? {}),
    };
    const trimmed = value.trim();
    if (!trimmed) {
      delete nextEntities[key];
    } else {
      nextEntities[key] = trimmed;
    }
    const next: LitterboxCardConfig = { ...this._config };
    if (Object.keys(nextEntities).length === 0) {
      delete next.entities;
    } else {
      next.entities = nextEntities;
    }
    this._emitConfig(next);
  }

  render() {
    const allDevices = getLitterboxDevices(this.hass);
    const devices = this._showAllDevices
      ? allDevices
      : allDevices.filter((d) => d.isLitterbox || d.id === this._config.device_id);
    const entityIds = Object.keys(this.hass?.states ?? {}).sort().slice(0, 150);

    return html`
      <div class="editor-root">
        <div class="group">
          <h3 class="group-title">${this._t('editor.device')}</h3>

          <div class="field">
            <label for="lb-ed-device">${this._t('editor.device')}</label>
            <select
              id="lb-ed-device"
              .value=${this._config.device_id ?? ''}
              @change=${(ev: Event) => {
                this._updateField(
                  'device_id',
                  (ev.currentTarget as HTMLSelectElement).value || undefined,
                );
              }}
            >
              <option value="">${this._t('editor.auto_detect')}</option>
              ${devices.map(
                (d) => html`
                  <option value=${d.id}>
                    ${d.name}${d.model ? ` (${d.model})` : ''}
                  </option>
                `,
              )}
            </select>
          </div>

          <label class="checkbox-row">
            <input
              type="checkbox"
              .checked=${this._showAllDevices}
              @change=${(ev: Event) => {
                this._showAllDevices = (ev.currentTarget as HTMLInputElement).checked;
              }}
            />
            <span>${this._t('editor.show_all_devices')}</span>
          </label>

          <div class="field">
            <label for="lb-ed-prefix">${this._t('editor.entity_prefix')}</label>
            <input
              id="lb-ed-prefix"
              type="text"
              placeholder=${this._t('editor.entity_prefix_hint')}
              .value=${this._config.entity_prefix ?? ''}
              @input=${(ev: Event) =>
                this._updateField(
                  'entity_prefix',
                  (ev.currentTarget as HTMLInputElement).value.trim() || undefined,
                )}
            />
          </div>

          <div class="field">
            <label for="lb-ed-title">${this._t('editor.title')}</label>
            <input
              id="lb-ed-title"
              type="text"
              placeholder="ER-SC08"
              .value=${this._config.title ?? ''}
              @input=${(ev: Event) =>
                this._updateField(
                  'title',
                  (ev.currentTarget as HTMLInputElement).value || undefined,
                )}
            />
          </div>

          <div class="field-row">
            <div class="field">
              <label for="lb-ed-theme">${this._t('editor.theme')}</label>
              <select
                id="lb-ed-theme"
                .value=${this._config.theme ?? 'auto'}
                @change=${(ev: Event) =>
                  this._updateField(
                    'theme',
                    (ev.currentTarget as HTMLSelectElement).value as ThemeMode,
                  )}
              >
                <option value="auto">${this._t('editor.theme_auto')}</option>
                <option value="light">${this._t('editor.theme_light')}</option>
                <option value="dark">${this._t('editor.theme_dark')}</option>
              </select>
            </div>

            <div class="field">
              <label for="lb-ed-lang">${this._t('editor.language')}</label>
              <select
                id="lb-ed-lang"
                .value=${this._config.language ?? 'auto'}
                @change=${(ev: Event) =>
                  this._updateField(
                    'language',
                    (ev.currentTarget as HTMLSelectElement).value as LanguageConfig,
                  )}
              >
                <option value="auto">${this._t('editor.lang_auto')}</option>
                <option value="de">${this._t('editor.lang_de')}</option>
                <option value="en">${this._t('editor.lang_en')}</option>
              </select>
            </div>
          </div>
        </div>

        <div class="group">
          <h3 class="group-title">${this._t('editor.sections')}</h3>
          <div class="toggles-grid">
            ${SECTION_FIELDS.map(
              (item) => html`
                <label class="checkbox-row">
                  <input
                    type="checkbox"
                    .checked=${this._config.sections?.[item.key] !== false}
                    @change=${(ev: Event) =>
                      this._updateSection(
                        item.key,
                        (ev.currentTarget as HTMLInputElement).checked,
                      )}
                  />
                  <span>${this._t(item.labelKey)}</span>
                </label>
              `,
            )}
          </div>
        </div>

        <div class="group">
          <h3 class="group-title">${this._t('editor.behavior')}</h3>
          <label class="checkbox-row">
            <input
              type="checkbox"
              .checked=${this._config.confirm_empty !== false}
              @change=${(ev: Event) =>
                this._updateField(
                  'confirm_empty',
                  (ev.currentTarget as HTMLInputElement).checked,
                )}
            />
            <span>${this._t('editor.confirm_empty')}</span>
          </label>
          <label class="checkbox-row">
            <input
              type="checkbox"
              .checked=${this._config.confirm_calibration !== false}
              @change=${(ev: Event) =>
                this._updateField(
                  'confirm_calibration',
                  (ev.currentTarget as HTMLInputElement).checked,
                )}
            />
            <span>${this._t('editor.confirm_calibration')}</span>
          </label>
          <label class="checkbox-row">
            <input
              type="checkbox"
              .checked=${this._config.show_clean_count !== false}
              @change=${(ev: Event) =>
                this._updateField(
                  'show_clean_count',
                  (ev.currentTarget as HTMLInputElement).checked,
                )}
            />
            <span>${this._t('editor.show_clean_count')}</span>
          </label>
          <label class="checkbox-row">
            <input
              type="checkbox"
              .checked=${Boolean(this._config.show_factory_reset)}
              @change=${(ev: Event) =>
                this._updateField(
                  'show_factory_reset',
                  (ev.currentTarget as HTMLInputElement).checked,
                )}
            />
            <span>${this._t('editor.show_factory_reset')}</span>
          </label>

          <div class="field-row">
            <div class="field">
              <label for="lb-ed-hours">${this._t('editor.timeline_hours')}</label>
              <input
                id="lb-ed-hours"
                type="number"
                min="1"
                max="168"
                .value=${String(this._config.timeline_hours ?? 24)}
                @change=${(ev: Event) => {
                  const val = Number((ev.currentTarget as HTMLInputElement).value);
                  if (Number.isFinite(val) && val > 0) {
                    this._updateField('timeline_hours', Math.min(168, Math.round(val)));
                  }
                }}
              />
            </div>
            <div class="field">
              <label for="lb-ed-limit">${this._t('editor.timeline_limit')}</label>
              <input
                id="lb-ed-limit"
                type="number"
                min="1"
                max="50"
                .value=${String(this._config.timeline_limit ?? 6)}
                @change=${(ev: Event) => {
                  const val = Number((ev.currentTarget as HTMLInputElement).value);
                  if (Number.isFinite(val) && val > 0) {
                    this._updateField('timeline_limit', Math.min(50, Math.round(val)));
                  }
                }}
              />
            </div>
          </div>
        </div>

        <details class="group">
          <summary>${this._t('editor.overrides')}</summary>
          <datalist id="lb-entity-options">
            ${entityIds.map((id) => html`<option value=${id}></option>`)}
          </datalist>
          <div class="overrides-list">
            ${OVERRIDE_FIELDS.map(
              (field) => html`
                <div class="field">
                  <label for=${`lb-ov-${field.key}`}>${this._t(field.labelKey)}</label>
                  <input
                    id=${`lb-ov-${field.key}`}
                    type="text"
                    list="lb-entity-options"
                    .value=${this._config.entities?.[field.key] ?? ''}
                    @change=${(ev: Event) =>
                      this._updateOverride(
                        field.key,
                        (ev.currentTarget as HTMLInputElement).value,
                      )}
                  />
                </div>
              `,
            )}
          </div>
        </details>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litterbox-card-editor': LitterboxCardEditor;
  }
}
