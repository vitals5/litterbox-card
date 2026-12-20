import { LitElement, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { localize } from '../localize';
import { timelineStyles } from '../styles/card.styles';
import type { SupportedLanguage, TimelineEntry } from '../types';
import {
  formatClockTime,
  formatStatusLabel,
  groupTimelineEntries,
} from '../utils/format';
import { fireEvent } from '../utils/state';

/**
 * Activity Timeline component displaying grouped state transitions
 * from `running_status` (DP 116) matching the screenshot's bottom card.
 */
@customElement('litterbox-activity-timeline')
export class LitterboxActivityTimeline extends LitElement {
  static styles = [timelineStyles];

  @property({ attribute: false }) public entries: TimelineEntry[] = [];
  @property({ type: Boolean }) public loading = false;
  @property({ type: Boolean }) public hasSensor = true;
  @property({ type: Number }) public limit = 6;
  @property({ type: String }) public language: SupportedLanguage = 'en';

  @state() private _expanded = false;

  private _t(key: string): string {
    return localize(this.language, key);
  }

  private _dotClass(stateStr: string, isFirst: boolean): string {
    const s = stateStr.toLowerCase();
    if (/fault|error|störung|fehler/.test(s)) return 'dot is-fault';
    if (/cat_in|cat_inside|cat_enter/.test(s)) return 'dot is-cat';
    if (isFirst) return 'dot is-latest';
    return 'dot';
  }

  private _formatGroupLabel(label: string): string {
    if (label === 'today') return this._t('timeline.today');
    if (label === 'yesterday') return this._t('timeline.yesterday');
    return label;
  }

  render() {
    const maxVisible = this._expanded ? this.entries.length : Math.max(1, this.limit);
    const visibleEntries = this.entries.slice(0, maxVisible);
    const groups = groupTimelineEntries(visibleEntries, this.language);
    const canToggleMore = this.entries.length > Math.max(1, this.limit);
    let renderedIndex = 0;

    return html`
      <section class="timeline-card" aria-label=${this._t('timeline.title')}>
        <div class="timeline-header">
          <h3 class="timeline-title">${this._t('timeline.title')}</h3>
          <button
            type="button"
            class="icon-btn ${this.loading ? 'spinning' : ''}"
            aria-label=${this._t('card.refresh')}
            title=${this._t('card.refresh')}
            @click=${() => fireEvent(this, 'refresh-timeline')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <polyline points="21 3 21 9 15 9" />
            </svg>
          </button>
        </div>

        ${!this.hasSensor
          ? html`<div class="empty-timeline">${this._t('timeline.no_sensor')}</div>`
          : this.loading && this.entries.length === 0
            ? html`
                <div class="shimmer"></div>
                <div class="shimmer" style="width: 82%"></div>
              `
            : groups.length === 0
              ? html`<div class="empty-timeline">${this._t('timeline.empty')}</div>`
              : html`
                  ${groups.map(
                    (group) => html`
                      <div class="day-group">
                        <div class="day-label">${this._formatGroupLabel(group.label)}</div>
                        <ul class="entries-list">
                          ${group.entries.map((entry) => {
                            const isLatest = renderedIndex === 0;
                            renderedIndex += 1;
                            return html`
                              <li class="entry-row">
                                <span class="dot-col">
                                  <span class=${this._dotClass(entry.state, isLatest)}></span>
                                </span>
                                <span class="entry-time">
                                  ${formatClockTime(entry.epochMs)}
                                </span>
                                <span class="entry-state">
                                  ${formatStatusLabel(entry.state, this.language)}
                                </span>
                              </li>
                            `;
                          })}
                        </ul>
                      </div>
                    `,
                  )}
                  ${canToggleMore
                    ? html`
                        <button
                          type="button"
                          class="toggle-more"
                          @click=${() => {
                            this._expanded = !this._expanded;
                          }}
                        >
                          ${this._expanded
                            ? this._t('timeline.show_less')
                            : `${this._t('timeline.show_more')} (${this.entries.length - this.limit})`}
                        </button>
                      `
                    : nothing}
                `}
      </section>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litterbox-activity-timeline': LitterboxActivityTimeline;
  }
}
