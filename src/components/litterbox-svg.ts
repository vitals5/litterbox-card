import { LitElement, css, html, svg } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import type { OperationalState } from '../types';
import { fireEvent } from '../utils/state';

/**
 * Technical line-art SVG illustration of the Thereye ER-SC08 cat litter box,
 * matching the uploaded design screenshot with interactive status overlays.
 */
@customElement('litterbox-svg')
export class LitterboxSvg extends LitElement {
  static styles = css`
    :host {
      display: block;
      width: 100%;
      user-select: none;
    }

    svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }

    .line-main {
      stroke: var(--lb-svg-stroke, #4b4742);
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
      fill: var(--lb-svg-fill, #faf8f5);
    }

    .line-body {
      stroke: var(--lb-svg-stroke, #4b4742);
      stroke-width: 1.4;
      stroke-linecap: round;
      stroke-linejoin: round;
      fill: var(--lb-svg-body-fill, #f5f2ed);
    }

    .line-detail {
      stroke: var(--lb-svg-stroke-soft, #7a746c);
      stroke-width: 1.05;
      stroke-linecap: round;
      stroke-linejoin: round;
      fill: none;
    }

    .line-thin {
      stroke: var(--lb-svg-stroke-soft, #8b847b);
      stroke-width: 0.9;
      stroke-linecap: round;
      fill: none;
    }

    .grate-slat {
      stroke: var(--lb-svg-stroke, #4b4742);
      stroke-width: 1.3;
      stroke-linecap: round;
      fill: none;
    }

    .grate-fill {
      fill: var(--lb-svg-cavity, #ebe6de);
      stroke: var(--lb-svg-stroke, #4b4742);
      stroke-width: 1.2;
    }

    .interactive-zone {
      cursor: pointer;
      outline: none;
    }

    .interactive-zone:focus-visible path,
    .interactive-zone:focus-visible rect {
      stroke: var(--lb-accent-blue, #2b8fd6);
      stroke-width: 2.2;
    }

    .bin-drawer {
      transition: fill 0.25s ease, stroke 0.25s ease, transform 0.35s ease;
    }

    .state-bin-alert .bin-drawer {
      fill: var(--lb-bin-alert-fill, rgba(217, 74, 56, 0.16));
      stroke: var(--lb-error, #d94a38);
      stroke-width: 1.9;
    }

    .state-bin-misplaced .bin-drawer {
      transform: translateY(4px);
    }

    .bin-pulse-dot {
      fill: var(--lb-error, #d94a38);
      animation: lb-pulse 1.6s ease-in-out infinite;
      transform-origin: center;
      transform-box: fill-box;
    }

    .cat-glow {
      fill: var(--lb-accent-amber, #c97b32);
      opacity: 0.14;
      animation: lb-breath 2.2s ease-in-out infinite;
    }

    .drum-group {
      transform-origin: 160px 104px;
    }

    .state-cleaning .grate-group {
      animation: lb-sift 1.9s ease-in-out infinite;
      transform-origin: 160px 108px;
    }

    .state-flattening .grate-group {
      animation: lb-flatten 1.6s ease-in-out infinite;
      transform-origin: 160px 108px;
    }

    .state-emptying .drum-group {
      animation: lb-empty-rock 2.2s ease-in-out infinite;
    }

    .state-cleaning .rotary-cap,
    .state-flattening .rotary-cap,
    .state-emptying .rotary-cap {
      stroke: var(--lb-accent-blue, #2b8fd6);
    }

    .status-ring {
      fill: none;
      stroke: var(--lb-accent-blue, #2b8fd6);
      stroke-width: 1.8;
      opacity: 0;
    }

    .state-cleaning .status-ring,
    .state-flattening .status-ring,
    .state-emptying .status-ring {
      opacity: 0.45;
      stroke-dasharray: 8 6;
      animation: lb-dash 1.8s linear infinite;
    }

    .state-fault .fault-indicator {
      fill: var(--lb-error, #d94a38);
      animation: lb-pulse 1.4s ease-in-out infinite;
      transform-origin: center;
      transform-box: fill-box;
    }

    .state-offline {
      opacity: 0.52;
      filter: grayscale(0.5);
    }

    @keyframes lb-sift {
      0%, 100% { transform: translateY(0) scaleY(1); }
      50% { transform: translateY(-3px) scaleY(0.95); }
    }

    @keyframes lb-flatten {
      0%, 100% { transform: translateX(0); }
      35% { transform: translateX(-3px); }
      70% { transform: translateX(3px); }
    }

    @keyframes lb-empty-rock {
      0%, 100% { transform: translateY(0) rotate(0deg); }
      50% { transform: translateY(-2px) rotate(-1.6deg); }
    }

    @keyframes lb-pulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.25); opacity: 0.65; }
    }

    @keyframes lb-breath {
      0%, 100% { opacity: 0.1; }
      50% { opacity: 0.24; }
    }

    @keyframes lb-dash {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: -28; }
    }

    @media (prefers-reduced-motion: reduce) {
      .grate-group,
      .drum-group,
      .bin-pulse-dot,
      .cat-glow,
      .status-ring,
      .fault-indicator {
        animation: none !important;
      }
    }
  `;

  @property({ type: String }) public state: OperationalState = 'standby';
  @property({ type: Boolean }) public binFull = false;
  @property({ type: Boolean }) public binMisplaced = false;
  @property({ type: Boolean }) public hasFault = false;
  @property({ type: String }) public ariaLabel = 'Thereye ER-SC08';

  private _onDrumClick(): void {
    fireEvent(this, 'drum-click');
  }

  private _onBinClick(ev: Event): void {
    ev.stopPropagation();
    fireEvent(this, 'bin-click');
  }

  private _onKeyActivate(ev: KeyboardEvent, handler: () => void): void {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      handler();
    }
  }

  render() {
    const classes = [
      `state-${this.state}`,
      this.binFull || this.binMisplaced ? 'state-bin-alert' : '',
      this.binMisplaced ? 'state-bin-misplaced' : '',
      this.hasFault ? 'state-fault' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return html`
      <svg
        class=${classes}
        viewBox="0 0 320 268"
        role="img"
        aria-label=${this.ariaLabel}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id="lb-grate-clip">
            <path d="M88,101 L232,101 C230,119 216,128 190,130 L130,130 C104,128 90,119 88,101 Z" />
          </clipPath>
        </defs>

        <!-- Subtle motion indicator halo around drum when running -->
        <path
          class="status-ring"
          d="M78,108 C78,60 98,38 160,38 C222,38 242,60 242,108"
        />

        <!-- Left & right splayed tapered legs (behind chassis lip) -->
        <g aria-hidden="true">
          <!-- Left leg -->
          <path
            class="line-body"
            d="M84,186 L69,248 C68.5,250.5 70,252 73,252 L92,252 C95,252 96.5,250 97,247.5 L108,186 Z"
          />
          <line class="line-thin" x1="76" y1="248" x2="90" y2="248" />
          <path class="line-thin" d="M76,252 L76,254.5 L89,254.5 L89,252" />

          <!-- Right leg -->
          <path
            class="line-body"
            d="M236,186 L251,248 C251.5,250.5 250,252 247,252 L228,252 C225,252 223.5,250 223,247.5 L212,186 Z"
          />
          <line class="line-thin" x1="244" y1="248" x2="230" y2="248" />
          <path class="line-thin" d="M231,252 L231,254.5 L244,254.5 L244,252" />
        </g>

        <!-- Hanging pull-out waste bin drawer (interactive zone) -->
        <g
          class="interactive-zone"
          role="button"
          tabindex="0"
          aria-label="Waste bin"
          @click=${this._onBinClick}
          @keydown=${(e: KeyboardEvent) => this._onKeyActivate(e, () => this._onBinClick(e))}
        >
          <!-- Upper neck / chute ribs -->
          <path class="line-body" d="M116,186 L204,186 L204,200 L116,200 Z" />
          <line class="line-detail" x1="128" y1="186" x2="128" y2="198" />
          <line class="line-detail" x1="146" y1="186" x2="146" y2="198" />
          <line class="line-detail" x1="154" y1="186" x2="154" y2="198" />
          <line class="line-detail" x1="162" y1="186" x2="162" y2="198" />
          <line class="line-detail" x1="170" y1="186" x2="170" y2="198" />
          <line class="line-detail" x1="178" y1="186" x2="178" y2="198" />
          <line class="line-detail" x1="192" y1="186" x2="192" y2="198" />
          <!-- Small top clips -->
          <rect class="line-detail" x="150" y="186" width="8" height="10" rx="1" />
          <rect class="line-detail" x="166" y="186" width="8" height="10" rx="1" />

          <!-- Hanging drawer lip & container -->
          <path
            class="line-main bin-drawer"
            d="M118,196 L202,196 C204.5,196 206,197.5 206,200 L206,204 L201,206 L199,240 C198.5,244 195.5,246.5 191,246.5 L129,246.5 C124.5,246.5 121.5,244 121,240 L119,206 L114,204 L114,200 C114,197.5 115.5,196 118,196 Z"
          />
          <!-- Inner lip seam -->
          <line class="line-thin" x1="119" y1="205" x2="201" y2="205" />
          <!-- Subtle bottom recessed outline -->
          <path class="line-thin" d="M133,241 C148,243 172,243 187,241" />

          ${this.binFull || this.binMisplaced
            ? svg`<circle class="bin-pulse-dot" cx="195" cy="204" r="5" />`
            : ''}
        </g>

        <!-- Main drum / open bowl + side rotary arms (interactive zone) -->
        <g
          class="interactive-zone drum-group"
          role="button"
          tabindex="0"
          aria-label="Litter drum"
          @click=${this._onDrumClick}
          @keydown=${(e: KeyboardEvent) => this._onKeyActivate(e, () => this._onDrumClick())}
        >
          <!-- Side support arms behind chassis -->
          <path
            class="line-body"
            d="M66,76 C66,69 70,66 76,66 L85,66 L85,126 L66,126 Z"
          />
          <path
            class="line-body"
            d="M254,76 C254,69 250,66 244,66 L235,66 L235,126 L254,126 Z"
          />

          <!-- Left ribbed rotary knob/cap -->
          <g class="rotary-cap">
            <rect class="line-main" x="58" y="88" width="9" height="44" rx="3" />
            <line class="line-thin" x1="59" y1="94" x2="66" y2="94" />
            <line class="line-thin" x1="59" y1="99" x2="66" y2="99" />
            <line class="line-thin" x1="59" y1="104" x2="66" y2="104" />
            <line class="line-thin" x1="59" y1="109" x2="66" y2="109" />
            <line class="line-thin" x1="59" y1="114" x2="66" y2="114" />
            <line class="line-thin" x1="59" y1="119" x2="66" y2="119" />
            <line class="line-thin" x1="59" y1="124" x2="66" y2="124" />
            <line class="line-thin" x1="59" y1="129" x2="66" y2="129" />
          </g>

          <!-- Right ribbed rotary knob/cap -->
          <g class="rotary-cap">
            <rect class="line-main" x="253" y="88" width="9" height="44" rx="3" />
            <line class="line-thin" x1="254" y1="94" x2="261" y2="94" />
            <line class="line-thin" x1="254" y1="99" x2="261" y2="99" />
            <line class="line-thin" x1="254" y1="104" x2="261" y2="104" />
            <line class="line-thin" x1="254" y1="109" x2="261" y2="109" />
            <line class="line-thin" x1="254" y1="114" x2="261" y2="114" />
            <line class="line-thin" x1="254" y1="119" x2="261" y2="119" />
            <line class="line-thin" x1="254" y1="124" x2="261" y2="124" />
            <line class="line-thin" x1="254" y1="129" x2="261" y2="129" />
          </g>

          <!-- Outer arched drum shell -->
          <path
            class="line-main"
            d="M84,124 L84,78 C84,56 102,48 160,48 C218,48 236,56 236,78 L236,124 Z"
          />

          <!-- Inner drum rim lip -->
          <path
            class="line-detail"
            d="M89,122 L89,80 C89,61 106,54 160,54 C214,54 231,61 231,80 L231,122"
          />

          <!-- Curved rear interior line -->
          <path class="line-thin" d="M90,94 Q160,84 230,94" />

          ${this.state === 'cat_inside'
            ? svg`<ellipse class="cat-glow" cx="160" cy="100" rx="54" ry="26" />`
            : ''}

          <!-- V-chevron / diagonal slatted sifting grate -->
          <g class="grate-group">
            <path
              class="grate-fill"
              d="M88,101 L232,101 C230,119 216,128 190,130 L130,130 C104,128 90,119 88,101 Z"
            />
            <!-- Top horizontal grate rail -->
            <line class="line-main" x1="89" y1="101" x2="231" y2="101" />
            <!-- Small latch pegs along grate bar -->
            <rect class="line-detail" x="113" y="96" width="8" height="5" rx="1" />
            <rect class="line-detail" x="199" y="96" width="8" height="5" rx="1" />

            <!-- Diagonal slats clipped cleanly to bowl contour -->
            <g clip-path="url(#lb-grate-clip)">
              <!-- Left slanted slats -->
              <line class="grate-slat" x1="94" y1="101" x2="108" y2="130" />
              <line class="grate-slat" x1="103" y1="101" x2="117" y2="130" />
              <line class="grate-slat" x1="112" y1="101" x2="126" y2="130" />
              <line class="grate-slat" x1="121" y1="101" x2="135" y2="130" />
              <line class="grate-slat" x1="130" y1="101" x2="144" y2="130" />
              <line class="grate-slat" x1="139" y1="101" x2="153" y2="130" />
              <line class="grate-slat" x1="148" y1="101" x2="162" y2="130" />
              <!-- Center V seam & opposing right slats -->
              <line class="grate-slat" x1="176" y1="101" x2="160" y2="130" />
              <line class="grate-slat" x1="185" y1="101" x2="169" y2="130" />
              <line class="grate-slat" x1="194" y1="101" x2="178" y2="130" />
              <line class="grate-slat" x1="203" y1="101" x2="187" y2="130" />
              <line class="grate-slat" x1="212" y1="101" x2="196" y2="130" />
              <line class="grate-slat" x1="221" y1="101" x2="205" y2="130" />
              <line class="grate-slat" x1="230" y1="101" x2="214" y2="130" />
              <!-- Diagonal divider bar matching screenshot chevron -->
              <path class="line-main" d="M145,101 L160,127" />
              <path class="line-main" d="M174,101 L160,127" />
            </g>
          </g>

          <!-- Vertical inner side arm accents -->
          <path class="line-detail" d="M77,66 L77,121" />
          <path class="line-detail" d="M243,66 L243,121" />
          <line class="line-thin" x1="72" y1="73" x2="72" y2="120" />
          <line class="line-thin" x1="248" y1="73" x2="248" y2="120" />
        </g>

        <!-- Main horizontal rounded chassis body -->
        <g>
          <path
            class="line-main"
            d="M68,128 C78,120 82,118 86,120 C110,136 210,136 234,120 C238,118 242,120 252,128 C258,133 259,140 259,150 L259,164 C259,179 249,187 232,187 L88,187 C71,187 61,179 61,164 L61,150 C61,140 62,133 68,128 Z"
          />

          <!-- Upper curved chassis seam -->
          <path
            class="line-detail"
            d="M64,142 C86,154 234,154 256,142"
          />

          <!-- Lower horizontal seam -->
          <path
            class="line-detail"
            d="M62,163 L258,163"
          />

          <!-- Center recessed display/latch bezel -->
          <rect
            class="line-body"
            x="141"
            y="148"
            width="38"
            height="19"
            rx="4"
          />

          <!-- Fault LED dot inside bezel when problem is active -->
          ${this.hasFault
            ? svg`<circle class="fault-indicator" cx="160" cy="157.5" r="3.6" />`
            : ''}

          <!-- Bottom edge chamfer line -->
          <path class="line-thin" d="M84,183 L236,183" />
        </g>
      </svg>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'litterbox-svg': LitterboxSvg;
  }
}
