import { afterEach, describe, expect, it, type vi } from 'vitest';
import '../src/index';
import type { LitterboxCard } from '../src/card';
import type { LitterboxSettingsPanel } from '../src/components/settings-panel';
import { createThereyeHass } from './fixtures';

async function flush(el: HTMLElement): Promise<void> {
  await (el as unknown as { updateComplete: Promise<boolean> }).updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await (el as unknown as { updateComplete: Promise<boolean> }).updateComplete;
}

describe('litterbox-card', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('registers custom card metadata on window.customCards', () => {
    expect(window.customCards?.some((c) => c.type === 'litterbox-card')).toBe(true);
  });

  it('defaults to full 12-column grid width', () => {
    const card = document.createElement('litterbox-card') as LitterboxCard;
    expect(card.getGridOptions().columns).toBe(12);
  });

  it('renders title, status row, SVG, daily record metrics, and timeline', async () => {
    const card = document.createElement('litterbox-card') as LitterboxCard;
    document.body.appendChild(card);

    card.setConfig({ type: 'custom:litterbox-card', language: 'en' });
    card.hass = createThereyeHass();
    await flush(card);

    const root = card.shadowRoot!;
    expect(root.querySelector('.card-title')?.textContent?.trim()).toBe('ER-SC08');
    expect(root.querySelector('.status-chip.running')?.textContent?.trim()).toBe('Standby');
    expect(root.querySelector('.status-chip.mode')?.textContent?.trim()).toBe('Auto Mode');
    expect(root.querySelector('litterbox-svg')).not.toBeNull();
    expect(root.textContent).toContain('3.266');
    expect(root.textContent).toContain('4');
    expect(root.textContent).toContain('114');

    const timeline = root.querySelector('litterbox-activity-timeline') as HTMLElement;
    expect(timeline).not.toBeNull();
    await flush(timeline);
    expect(timeline.shadowRoot?.textContent).toContain('Standby');
    expect(timeline.shadowRoot?.textContent).toContain('Cat left');
  });

  it('calls lock.lock when toggling child lock tile', async () => {
    const hass = createThereyeHass();
    const card = document.createElement('litterbox-card') as LitterboxCard;
    document.body.appendChild(card);

    card.setConfig({ type: 'custom:litterbox-card', control_debounce_ms: 0 });
    card.hass = hass;
    await flush(card);

    const lockBtn = card.shadowRoot!.querySelector(
      '[aria-label="Toggle child lock"]',
    ) as HTMLButtonElement;
    lockBtn.click();
    await flush(card);

    expect(hass.callService).toHaveBeenCalledWith('lock', 'lock', {
      entity_id: 'lock.cat_litter_box_child_lock',
    });
  });

  it('calls button.press for Clean/Flatten and gates Empty behind confirmation', async () => {
    const hass = createThereyeHass();
    const card = document.createElement('litterbox-card') as LitterboxCard;
    document.body.appendChild(card);

    card.setConfig({
      type: 'custom:litterbox-card',
      control_debounce_ms: 0,
      confirm_empty: true,
    });
    card.hass = hass;
    await flush(card);

    const buttons = Array.from(
      card.shadowRoot!.querySelectorAll('.action-btn'),
    ) as HTMLButtonElement[];

    buttons[0].click();
    await flush(card);
    expect(hass.callService).toHaveBeenCalledWith('button', 'press', {
      entity_id: 'button.cat_litter_box_clean',
    });

    buttons[1].click();
    await flush(card);
    expect(hass.callService).toHaveBeenCalledWith('button', 'press', {
      entity_id: 'button.cat_litter_box_flatten',
    });

    // Empty opens confirmation bar instead of calling service immediately
    (hass.callService as ReturnType<typeof vi.fn>).mockClear();
    buttons[2].click();
    await flush(card);
    expect(hass.callService).not.toHaveBeenCalled();

    const confirmBtn = card.shadowRoot!.querySelector(
      '.confirm-bar .btn.danger',
    ) as HTMLButtonElement;
    expect(confirmBtn).not.toBeNull();
    confirmBtn.click();
    await flush(card);

    expect(hass.callService).toHaveBeenCalledWith('button', 'press', {
      entity_id: 'button.cat_litter_box_empty',
    });
  });

  it('opens settings panel and invokes number, switch, time, and select services', async () => {
    const hass = createThereyeHass();
    const card = document.createElement('litterbox-card') as LitterboxCard;
    document.body.appendChild(card);

    card.setConfig({ type: 'custom:litterbox-card', language: 'en' });
    card.hass = hass;
    await flush(card);

    const settingTile = card.shadowRoot!.querySelector(
      '[aria-label="Open settings"]',
    ) as HTMLButtonElement;
    settingTile.click();
    await flush(card);

    const panel = card.shadowRoot!.querySelector(
      'litterbox-settings-panel',
    ) as LitterboxSettingsPanel;
    expect(panel).not.toBeNull();
    await flush(panel);

    const pRoot = panel.shadowRoot!;

    // Toggle Kitten mode switch
    const kittenSwitch = pRoot.querySelector(
      'button[role="switch"][aria-label="Kitten mode"]',
    ) as HTMLButtonElement;
    kittenSwitch.click();
    await flush(panel);
    expect(hass.callService).toHaveBeenCalledWith('switch', 'turn_on', {
      entity_id: 'switch.cat_litter_box_kitten_mode',
    });

    // Change Delay clean time slider
    const slider = pRoot.querySelector('input[type="range"]') as HTMLInputElement;
    slider.value = '12';
    slider.dispatchEvent(new Event('change'));
    await flush(panel);
    expect(hass.callService).toHaveBeenCalledWith('number', 'set_value', {
      entity_id: 'number.cat_litter_box_delay_clean_time',
      value: 12,
    });

    // Change Silent mode start time (normalizes HH:MM -> HH:MM:SS)
    const startInput = pRoot.querySelector('#lb-silent-start') as HTMLInputElement;
    startInput.value = '23:15';
    startInput.dispatchEvent(new Event('change'));
    await flush(panel);
    expect(hass.callService).toHaveBeenCalledWith('time', 'set_value', {
      entity_id: 'time.cat_litter_box_silent_mode_start',
      time: '23:15:00',
    });

    // Change Weight unit select to lb
    const lbBtn = Array.from(pRoot.querySelectorAll('.seg-btn')).find(
      (b) => b.textContent?.trim() === 'lb',
    ) as HTMLButtonElement;
    lbBtn.click();
    await flush(panel);
    expect(hass.callService).toHaveBeenCalledWith('select', 'select_option', {
      entity_id: 'select.cat_litter_box_weight_unit',
      option: 'lb',
    });
  });

  it('displays alert banners for full waste bin and hardware fault descriptions', async () => {
    const hass = createThereyeHass();
    hass.states['binary_sensor.cat_litter_box_garbage_box_full'].state = 'on';
    hass.states['binary_sensor.cat_litter_box_problem'].state = 'on';
    hass.states['binary_sensor.cat_litter_box_problem'].attributes = {
      fault_code: 1,
      description: 'Motor fault',
    };

    const card = document.createElement('litterbox-card') as LitterboxCard;
    document.body.appendChild(card);

    card.setConfig({ type: 'custom:litterbox-card', language: 'de' });
    card.hass = hass;
    await flush(card);

    const banners = card.shadowRoot!.querySelectorAll('.alert-banner');
    expect(banners.length).toBe(2);
    expect(card.shadowRoot!.textContent).toContain('Motorstörung');
    expect(card.shadowRoot!.textContent).toContain('Abfallbehälter ist voll');
  });
});
