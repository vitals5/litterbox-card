import { css } from 'lit';

export const cardStyles = css`
  :host {
    display: block;
    font-family:
      var(--ha-card-font-family, var(--paper-font-body1_-_font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif));
    color: var(--lb-text);
    -webkit-font-smoothing: antialiased;

    /* Default warm light palette inspired by the ER-SC08 screenshot */
    --lb-bg: #f6f3ee;
    --lb-surface: #ffffff;
    --lb-surface-subtle: #efebe4;
    --lb-surface-hover: #f9f7f3;
    --lb-border: rgba(45, 42, 38, 0.08);
    --lb-shadow: 0 2px 10px rgba(34, 30, 24, 0.05);
    --lb-shadow-lg: 0 12px 32px rgba(24, 21, 18, 0.14);

    --lb-text: #22201d;
    --lb-text-secondary: #6e6961;
    --lb-text-muted: #989288;

    --lb-accent-blue: #2b8fd6;
    --lb-accent-blue-soft: rgba(43, 143, 214, 0.12);
    --lb-accent-teal: #1a6b5c;
    --lb-accent-teal-soft: rgba(26, 107, 92, 0.12);
    --lb-accent-amber: #c97b32;
    --lb-accent-amber-soft: rgba(201, 123, 50, 0.12);
    --lb-accent-green: #2c8a56;
    --lb-accent-green-soft: rgba(44, 138, 86, 0.13);

    --lb-error: #d94a38;
    --lb-error-soft: rgba(217, 74, 56, 0.12);
    --lb-warning: #d4821e;
    --lb-warning-soft: rgba(212, 130, 30, 0.13);

    --lb-badge-neutral: #848484;
    --lb-icon-ring: #9d9992;
    --lb-icon-stroke: #5e5a54;

    --lb-svg-stroke: #4b4742;
    --lb-svg-stroke-soft: #817b72;
    --lb-svg-fill: #fcfbf9;
    --lb-svg-body-fill: #f6f3ee;
    --lb-svg-cavity: #ece7df;
    --lb-bin-alert-fill: rgba(217, 74, 56, 0.16);

    --lb-radius-card: 22px;
    --lb-radius-panel: 20px;
    --lb-radius-tile: 18px;
    --lb-radius-sm: 12px;
  }

  :host([data-theme='dark']) {
    --lb-bg: #181a1f;
    --lb-surface: #23262d;
    --lb-surface-subtle: #2c303a;
    --lb-surface-hover: #2f343f;
    --lb-border: rgba(255, 255, 255, 0.08);
    --lb-shadow: 0 2px 12px rgba(0, 0, 0, 0.28);
    --lb-shadow-lg: 0 14px 36px rgba(0, 0, 0, 0.5);

    --lb-text: #f0eee9;
    --lb-text-secondary: #b0aaa0;
    --lb-text-muted: #848078;

    --lb-accent-blue: #4eaef0;
    --lb-accent-blue-soft: rgba(78, 174, 240, 0.16);
    --lb-accent-teal: #49b8a1;
    --lb-accent-teal-soft: rgba(73, 184, 161, 0.16);
    --lb-accent-amber: #e29a50;
    --lb-accent-amber-soft: rgba(226, 154, 80, 0.16);
    --lb-accent-green: #4dbd7c;
    --lb-accent-green-soft: rgba(77, 189, 124, 0.16);

    --lb-error: #f06d5b;
    --lb-error-soft: rgba(240, 109, 91, 0.18);
    --lb-warning: #eca043;
    --lb-warning-soft: rgba(236, 160, 67, 0.18);

    --lb-badge-neutral: #585e6a;
    --lb-icon-ring: #7c828f;
    --lb-icon-stroke: #cfd3dc;

    --lb-svg-stroke: #d4d0c9;
    --lb-svg-stroke-soft: #8d8a84;
    --lb-svg-fill: #272b33;
    --lb-svg-body-fill: #20232a;
    --lb-svg-cavity: #17191e;
    --lb-bin-alert-fill: rgba(240, 109, 91, 0.24);
  }

  * {
    box-sizing: border-box;
  }

  ha-card,
  .card-root {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 14px;
    background: var(--lb-bg);
    color: var(--lb-text);
    border-radius: var(--ha-card-border-radius, var(--lb-radius-card));
    padding: 18px 16px 18px;
    border: 1px solid var(--lb-border);
    box-shadow: var(--lb-shadow);
    overflow: hidden;
  }

  /* Header */
  .card-header {
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    min-height: 28px;
  }

  .card-title {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 700;
    letter-spacing: 0.01em;
    color: var(--lb-text);
  }

  .header-action {
    position: absolute;
    right: 0;
    top: 50%;
    transform: translateY(-50%);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--lb-text-secondary);
    cursor: pointer;
    transition: background-color 0.2s ease, color 0.2s ease;
  }

  .header-action:hover {
    background: var(--lb-surface-subtle);
    color: var(--lb-text);
  }

  /* Status row */
  .status-row {
    display: flex;
    align-items: center;
    justify-content: space-around;
    gap: 12px;
    padding: 0 12px;
    margin-top: -4px;
  }

  .status-chip {
    background: none;
    border: none;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.96rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.2s ease, opacity 0.2s ease;
  }

  .status-chip:hover {
    background: var(--lb-surface-subtle);
  }

  .status-chip.running {
    color: var(--lb-accent-blue);
  }

  .status-chip.mode {
    color: var(--lb-accent-teal);
  }

  .status-chip.is-fault {
    color: var(--lb-error);
  }

  .status-chip.is-cat {
    color: var(--lb-accent-amber);
  }

  /* Active alert banner */
  .alerts-stack {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .alert-banner {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 14px;
    border-radius: 14px;
    border: 1px solid transparent;
    text-align: left;
    font: inherit;
    cursor: pointer;
    transition: transform 0.15s ease, filter 0.15s ease;
  }

  .alert-banner:hover {
    filter: brightness(0.98);
  }

  .alert-banner.error {
    background: var(--lb-error-soft);
    border-color: color-mix(in srgb, var(--lb-error) 28%, transparent);
    color: var(--lb-error);
  }

  .alert-banner.warning {
    background: var(--lb-warning-soft);
    border-color: color-mix(in srgb, var(--lb-warning) 28%, transparent);
    color: var(--lb-warning);
  }

  .alert-banner.info {
    background: var(--lb-accent-blue-soft);
    border-color: color-mix(in srgb, var(--lb-accent-blue) 26%, transparent);
    color: var(--lb-accent-blue);
  }

  .alert-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }

  .alert-label {
    font-size: 0.88rem;
    font-weight: 600;
    line-height: 1.25;
  }

  .alert-detail {
    font-size: 0.78rem;
    opacity: 0.88;
    margin-top: 1px;
  }

  /* Hero split: SVG + right utility column */
  .hero-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 92px;
    gap: 10px;
    align-items: center;
    padding-top: 2px;
  }

  .hero-illustration {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    padding: 0 2px;
  }

  .hero-illustration litterbox-svg {
    max-width: 280px;
  }

  .hero-rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  /* Circular health/bin badge (replaces Post Sale) */
  .health-badge-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    color: var(--lb-text);
    font: inherit;
  }

  .health-circle {
    width: 46px;
    height: 46px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--lb-accent-teal);
    color: #ffffff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    transition: transform 0.2s ease, background-color 0.2s ease;
  }

  .health-badge-wrap:hover .health-circle {
    transform: scale(1.05);
  }

  .health-circle.ok {
    background: var(--lb-accent-green);
  }

  .health-circle.warning {
    background: var(--lb-warning);
  }

  .health-circle.error {
    background: var(--lb-error);
  }

  .health-circle.cat {
    background: var(--lb-accent-amber);
  }

  .health-circle.cleaning {
    background: var(--lb-accent-blue);
  }

  .health-circle.offline {
    background: var(--lb-badge-neutral);
  }

  .health-label {
    font-size: 0.78rem;
    font-weight: 500;
    color: var(--lb-text-secondary);
    text-align: center;
    line-height: 1.1;
  }

  /* Square white tiles (Lock & Setting) */
  .rail-tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 84px;
    height: 84px;
    border: 1px solid var(--lb-border);
    border-radius: var(--lb-radius-tile);
    background: var(--lb-surface);
    color: var(--lb-text);
    box-shadow: var(--lb-shadow);
    cursor: pointer;
    font: inherit;
    padding: 8px;
    transition: transform 0.16s ease, background-color 0.2s ease, border-color 0.2s ease;
  }

  .rail-tile:hover:not(:disabled) {
    background: var(--lb-surface-hover);
    transform: translateY(-1px);
  }

  .rail-tile:active:not(:disabled) {
    transform: scale(0.97);
  }

  .rail-tile:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .rail-tile.active {
    border-color: color-mix(in srgb, var(--lb-accent-amber) 45%, transparent);
    background: color-mix(in srgb, var(--lb-accent-amber) 8%, var(--lb-surface));
    color: var(--lb-accent-amber);
  }

  .rail-tile.active-blue {
    border-color: color-mix(in srgb, var(--lb-accent-blue) 45%, transparent);
    background: color-mix(in srgb, var(--lb-accent-blue) 8%, var(--lb-surface));
    color: var(--lb-accent-blue);
  }

  .rail-tile-label {
    font-size: 0.84rem;
    font-weight: 500;
    color: var(--lb-text);
    line-height: 1.1;
  }

  .rail-tile.active .rail-tile-label {
    color: var(--lb-accent-amber);
    font-weight: 600;
  }

  /* Middle 3-button action bar */
  .actions-panel {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    background: var(--lb-surface);
    border-radius: var(--lb-radius-panel);
    border: 1px solid var(--lb-border);
    box-shadow: var(--lb-shadow);
    padding: 14px 10px 12px;
  }

  .action-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: none;
    border: none;
    padding: 6px 4px;
    border-radius: 14px;
    cursor: pointer;
    color: var(--lb-text);
    font: inherit;
    transition: background-color 0.18s ease, transform 0.14s ease, opacity 0.2s ease;
  }

  .action-btn:hover:not(:disabled) {
    background: var(--lb-surface-hover);
  }

  .action-btn:active:not(:disabled) {
    transform: scale(0.95);
  }

  .action-btn:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }

  .action-ring {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    border: 1.8px solid var(--lb-icon-ring);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;
  }

  .action-ring::before {
    content: '';
    position: absolute;
    inset: 2.5px;
    border-radius: 50%;
    border: 1px solid color-mix(in srgb, var(--lb-icon-ring) 55%, transparent);
    pointer-events: none;
  }

  .action-btn.is-active .action-ring {
    border-color: var(--lb-accent-blue);
    background: var(--lb-accent-blue-soft);
    color: var(--lb-accent-blue);
  }

  .action-btn.is-active .action-ring::before {
    border-color: color-mix(in srgb, var(--lb-accent-blue) 45%, transparent);
  }

  .action-btn.is-danger .action-ring {
    border-color: var(--lb-error);
    color: var(--lb-error);
  }

  .action-btn.is-sent .action-ring {
    border-color: var(--lb-accent-green);
    background: var(--lb-accent-green-soft);
    color: var(--lb-accent-green);
  }

  .action-btn-label {
    font-size: 0.88rem;
    font-weight: 500;
    color: var(--lb-text);
  }

  .action-btn.is-active .action-btn-label {
    color: var(--lb-accent-blue);
    font-weight: 600;
  }

  /* Inline confirmation bar */
  .confirm-bar {
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: var(--lb-surface);
    border: 1px solid color-mix(in srgb, var(--lb-error) 35%, transparent);
    border-radius: 16px;
    padding: 12px 14px;
    box-shadow: var(--lb-shadow);
    animation: lb-slide-in 0.2s ease;
  }

  .confirm-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .confirm-title {
    font-size: 0.92rem;
    font-weight: 700;
    color: var(--lb-text);
  }

  .confirm-desc {
    font-size: 0.8rem;
    color: var(--lb-text-secondary);
    line-height: 1.35;
  }

  .confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .btn {
    border: 1px solid var(--lb-border);
    border-radius: 10px;
    padding: 7px 14px;
    font: inherit;
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
    background: var(--lb-surface-subtle);
    color: var(--lb-text);
    transition: filter 0.15s ease, background-color 0.15s ease;
  }

  .btn:hover {
    filter: brightness(0.96);
  }

  .btn.danger {
    background: var(--lb-error);
    border-color: var(--lb-error);
    color: #ffffff;
  }

  .btn.primary {
    background: var(--lb-accent-blue);
    border-color: var(--lb-accent-blue);
    color: #ffffff;
  }

  /* Daily Record card */
  .section-card {
    background: var(--lb-surface);
    border-radius: var(--lb-radius-panel);
    border: 1px solid var(--lb-border);
    box-shadow: var(--lb-shadow);
    padding: 15px 16px 16px;
  }

  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 12px;
  }

  .section-title {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--lb-text);
  }

  .count-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px;
    border-radius: 999px;
    border: none;
    background: var(--lb-surface-subtle);
    color: var(--lb-text-secondary);
    font: inherit;
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
  }

  .count-pill:hover {
    color: var(--lb-text);
  }

  .daily-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
    text-align: center;
  }

  .metric-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    background: none;
    border: none;
    padding: 4px 2px;
    border-radius: 12px;
    cursor: pointer;
    font: inherit;
    transition: background-color 0.16s ease;
  }

  .metric-btn:hover {
    background: var(--lb-surface-hover);
  }

  .metric-label {
    font-size: 0.84rem;
    font-weight: 500;
    color: var(--lb-text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .metric-value {
    font-size: 1.18rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--lb-accent-amber);
    line-height: 1.25;
  }

  .metric-unit {
    font-size: 0.84rem;
    font-weight: 500;
    color: var(--lb-accent-amber);
    opacity: 0.92;
  }

  /* Empty / error state */
  .empty-box {
    background: var(--lb-surface);
    border-radius: var(--lb-radius-panel);
    border: 1px dashed var(--lb-icon-ring);
    padding: 24px 18px;
    text-align: center;
    color: var(--lb-text-secondary);
  }

  .empty-box h3 {
    margin: 0 0 6px;
    font-size: 1rem;
    color: var(--lb-text);
  }

  .empty-box p {
    margin: 0;
    font-size: 0.86rem;
    line-height: 1.45;
  }

  /* Toast message */
  .toast-bar {
    position: absolute;
    left: 50%;
    bottom: 14px;
    transform: translateX(-50%);
    padding: 7px 14px;
    border-radius: 999px;
    background: var(--lb-text);
    color: var(--lb-bg);
    font-size: 0.8rem;
    font-weight: 600;
    box-shadow: var(--lb-shadow-lg);
    pointer-events: none;
    z-index: 20;
    animation: lb-fade-up 0.18s ease;
  }

  .toast-bar.error {
    background: var(--lb-error);
    color: #ffffff;
  }

  /* Keyboard focus rings */
  button:focus-visible,
  input:focus-visible,
  select:focus-visible {
    outline: 2px solid var(--lb-accent-blue);
    outline-offset: 2px;
  }

  @keyframes lb-slide-in {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes lb-fade-up {
    from {
      opacity: 0;
      transform: translate(-50%, 6px);
    }
    to {
      opacity: 1;
      transform: translate(-50%, 0);
    }
  }

  @media (max-width: 340px) {
    .hero-grid {
      grid-template-columns: minmax(0, 1fr) 78px;
    }

    .rail-tile {
      width: 74px;
      height: 74px;
    }
  }
`;

export const timelineStyles = css`
  :host {
    display: block;
  }

  .timeline-card {
    background: var(--lb-surface, #ffffff);
    border-radius: var(--lb-radius-panel, 20px);
    border: 1px solid var(--lb-border, rgba(0, 0, 0, 0.08));
    box-shadow: var(--lb-shadow, 0 2px 10px rgba(0, 0, 0, 0.05));
    padding: 15px 16px 14px;
  }

  .timeline-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
  }

  .timeline-title {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--lb-text, #22201d);
  }

  .icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: none;
    background: transparent;
    color: var(--lb-text-secondary, #6e6961);
    cursor: pointer;
    transition: background-color 0.16s ease, color 0.16s ease;
  }

  .icon-btn:hover {
    background: var(--lb-surface-subtle, #efebe4);
    color: var(--lb-text, #22201d);
  }

  .icon-btn.spinning svg {
    animation: lb-spin 0.9s linear infinite;
  }

  .day-group + .day-group {
    margin-top: 12px;
  }

  .day-label {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--lb-text, #22201d);
    padding-left: 8px;
    margin-bottom: 8px;
  }

  .entries-list {
    list-style: none;
    margin: 0;
    padding: 0;
    position: relative;
  }

  .entry-row {
    display: grid;
    grid-template-columns: 16px auto minmax(0, 1fr);
    align-items: baseline;
    column-gap: 10px;
    padding: 7px 0;
    position: relative;
  }

  .entry-row + .entry-row {
    border-top: 1px solid color-mix(in srgb, var(--lb-border, rgba(0, 0, 0, 0.08)) 65%, transparent);
  }

  .dot-col {
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--lb-text-secondary, #4f4c47);
    flex-shrink: 0;
    z-index: 1;
  }

  .dot.is-latest {
    background: var(--lb-accent-blue, #2b8fd6);
    box-shadow: 0 0 0 3px var(--lb-accent-blue-soft, rgba(43, 143, 214, 0.14));
  }

  .dot.is-cat {
    background: var(--lb-accent-amber, #c97b32);
  }

  .dot.is-fault {
    background: var(--lb-error, #d94a38);
  }

  .entry-time {
    font-variant-numeric: tabular-nums;
    font-size: 0.88rem;
    font-weight: 500;
    color: var(--lb-text, #22201d);
    white-space: nowrap;
  }

  .entry-state {
    font-size: 0.88rem;
    color: var(--lb-text-secondary, #4e4a44);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .empty-timeline {
    padding: 10px 4px;
    font-size: 0.86rem;
    color: var(--lb-text-muted, #989288);
    text-align: center;
  }

  .toggle-more {
    display: block;
    width: 100%;
    margin-top: 8px;
    padding: 6px 8px;
    border: none;
    border-radius: 10px;
    background: transparent;
    color: var(--lb-accent-blue, #2b8fd6);
    font: inherit;
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
  }

  .toggle-more:hover {
    background: var(--lb-surface-subtle, #efebe4);
  }

  .shimmer {
    height: 14px;
    border-radius: 7px;
    background: linear-gradient(
      90deg,
      var(--lb-surface-subtle, #efebe4) 25%,
      var(--lb-surface-hover, #f9f7f3) 50%,
      var(--lb-surface-subtle, #efebe4) 75%
    );
    background-size: 200% 100%;
    animation: lb-shimmer 1.2s ease-in-out infinite;
    margin: 10px 0;
  }

  @keyframes lb-shimmer {
    from { background-position: 200% 0; }
    to { background-position: -200% 0; }
  }

  @keyframes lb-spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;

export const settingsStyles = css`
  :host {
    display: block;
  }

  .overlay {
    position: fixed;
    inset: 0;
    z-index: 900;
    background: rgba(15, 14, 12, 0.42);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    animation: lb-fade 0.16s ease;
  }

  .panel {
    width: 100%;
    max-width: 440px;
    max-height: min(88vh, 720px);
    display: flex;
    flex-direction: column;
    background: var(--lb-bg, #f6f3ee);
    color: var(--lb-text, #22201d);
    border-radius: 22px;
    border: 1px solid var(--lb-border, rgba(0, 0, 0, 0.08));
    box-shadow: var(--lb-shadow-lg, 0 12px 32px rgba(0, 0, 0, 0.2));
    overflow: hidden;
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 18px 12px;
    border-bottom: 1px solid var(--lb-border, rgba(0, 0, 0, 0.08));
    background: var(--lb-surface, #ffffff);
  }

  .panel-title {
    margin: 0;
    font-size: 1.08rem;
    font-weight: 700;
  }

  .close-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 50%;
    background: var(--lb-surface-subtle, #efebe4);
    color: var(--lb-text, #22201d);
    cursor: pointer;
    font-size: 1rem;
  }

  .close-btn:hover {
    filter: brightness(0.95);
  }

  .panel-body {
    overflow-y: auto;
    padding: 14px 16px 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .group {
    background: var(--lb-surface, #ffffff);
    border-radius: 16px;
    border: 1px solid var(--lb-border, rgba(0, 0, 0, 0.08));
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .group-title {
    margin: 0;
    font-size: 0.78rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--lb-text-muted, #989288);
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .row-col {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .row-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .row-label {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--lb-text, #22201d);
  }

  .row-desc {
    font-size: 0.76rem;
    color: var(--lb-text-secondary, #6e6961);
    line-height: 1.3;
    margin-top: 2px;
  }

  .value-badge {
    font-size: 0.86rem;
    font-weight: 700;
    color: var(--lb-accent-amber, #c97b32);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  input[type='range'] {
    width: 100%;
    accent-color: var(--lb-accent-blue, #2b8fd6);
    cursor: pointer;
  }

  /* Toggle switch */
  .switch {
    position: relative;
    display: inline-flex;
    width: 44px;
    height: 26px;
    flex-shrink: 0;
    border: none;
    border-radius: 999px;
    padding: 3px;
    background: var(--lb-surface-subtle, #ded9d0);
    cursor: pointer;
    transition: background-color 0.2s ease;
  }

  .switch[aria-checked='true'] {
    background: var(--lb-accent-teal, #1a6b5c);
  }

  .switch:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .switch-thumb {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);
    transform: translateX(0);
    transition: transform 0.2s ease;
  }

  .switch[aria-checked='true'] .switch-thumb {
    transform: translateX(18px);
  }

  /* Segmented control */
  .segmented {
    display: inline-flex;
    background: var(--lb-surface-subtle, #efebe4);
    border-radius: 10px;
    padding: 3px;
    gap: 2px;
  }

  .seg-btn {
    border: none;
    border-radius: 8px;
    padding: 5px 12px;
    font: inherit;
    font-size: 0.82rem;
    font-weight: 600;
    background: transparent;
    color: var(--lb-text-secondary, #6e6961);
    cursor: pointer;
    transition: background-color 0.16s ease, color 0.16s ease;
  }

  .seg-btn.active {
    background: var(--lb-surface, #ffffff);
    color: var(--lb-text, #22201d);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  }

  .seg-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  /* Time pickers */
  .time-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .time-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .time-field label {
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--lb-text-secondary, #6e6961);
  }

  .time-field input[type='time'] {
    font: inherit;
    font-size: 0.88rem;
    font-variant-numeric: tabular-nums;
    padding: 6px 10px;
    border-radius: 10px;
    border: 1px solid var(--lb-border, rgba(0, 0, 0, 0.12));
    background: var(--lb-surface-subtle, #f6f3ee);
    color: var(--lb-text, #22201d);
  }

  /* Action button */
  .pill-btn {
    border: 1px solid var(--lb-border, rgba(0, 0, 0, 0.12));
    border-radius: 10px;
    padding: 6px 12px;
    font: inherit;
    font-size: 0.82rem;
    font-weight: 600;
    background: var(--lb-surface-subtle, #efebe4);
    color: var(--lb-text, #22201d);
    cursor: pointer;
    white-space: nowrap;
  }

  .pill-btn.danger {
    background: var(--lb-error-soft, rgba(217, 74, 56, 0.12));
    border-color: color-mix(in srgb, var(--lb-error, #d94a38) 35%, transparent);
    color: var(--lb-error, #d94a38);
  }

  .pill-btn.danger-solid {
    background: var(--lb-error, #d94a38);
    border-color: var(--lb-error, #d94a38);
    color: #ffffff;
  }

  .inline-confirm {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--lb-error-soft, rgba(217, 74, 56, 0.12));
    border: 1px solid color-mix(in srgb, var(--lb-error, #d94a38) 28%, transparent);
  }

  .inline-confirm p {
    margin: 0;
    font-size: 0.78rem;
    color: var(--lb-text, #22201d);
    line-height: 1.35;
  }

  .inline-confirm-btns {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  /* Diagnostics chips */
  .diag-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .diag-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.86rem;
    padding: 2px 0;
  }

  .diag-chip {
    display: inline-flex;
    align-items: center;
    padding: 2px 9px;
    border-radius: 999px;
    font-size: 0.76rem;
    font-weight: 600;
  }

  .diag-chip.ok {
    background: var(--lb-accent-green-soft, rgba(44, 138, 86, 0.12));
    color: var(--lb-accent-green, #2c8a56);
  }

  .diag-chip.warn {
    background: var(--lb-warning-soft, rgba(212, 130, 30, 0.14));
    color: var(--lb-warning, #d4821e);
  }

  .diag-chip.error {
    background: var(--lb-error-soft, rgba(217, 74, 56, 0.14));
    color: var(--lb-error, #d94a38);
  }

  .diag-chip.neutral {
    background: var(--lb-surface-subtle, #efebe4);
    color: var(--lb-text-secondary, #6e6961);
  }

  .empty-settings {
    text-align: center;
    color: var(--lb-text-secondary, #6e6961);
    font-size: 0.88rem;
    padding: 20px 10px;
  }

  @keyframes lb-fade {
    from { opacity: 0; }
    to { opacity: 1; }
  }
`;

export const editorStyles = css`
  :host {
    display: block;
    font-family: var(--ha-card-font-family, inherit);
    color: var(--primary-text-color, #22201d);
  }

  .editor-root {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 4px 0;
  }

  .group {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border-radius: 12px;
    border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    background: var(--card-background-color, transparent);
  }

  .group-title {
    margin: 0;
    font-size: 0.84rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    opacity: 0.78;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .field-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  label {
    font-size: 0.82rem;
    font-weight: 600;
  }

  input[type='text'],
  input[type='number'],
  select {
    font: inherit;
    font-size: 0.88rem;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.18));
    background: var(--card-background-color, #ffffff);
    color: var(--primary-text-color, #22201d);
  }

  .checkbox-row {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.86rem;
    cursor: pointer;
  }

  .toggles-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 6px 12px;
  }

  details summary {
    cursor: pointer;
    font-size: 0.86rem;
    font-weight: 700;
    user-select: none;
  }

  .overrides-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 10px;
  }
`;
