# Litterbox Card (Thereye ER-SC08)

HACS-kompatible Home Assistant Lovelace Custom Card für das **Thereye ER-SC08** Katzenklo (`tuya-local`, `thereye_ersc08_catlitterbox.yaml`).

Das Design orientiert sich direkt an der Hersteller-App mit warmem Creme-Farbschema (plus automatischem Dark Mode), interaktiver technischer SVG-Zeichnung des ER-SC08, Aktionsleiste, Tageswerten (`Daily Record`), Aktivitätsverlauf (`Activity Timeline`) und integriertem Einstellungs-Panel.

<p align="center">
  <img src="https://raw.githubusercontent.com/vitals5/litterbox-card/main/docs/screenshot.jpg" alt="Litterbox Card Screenshot (Thereye ER-SC08 Dark Mode)" width="380" />
</p>

## Features

- **Zero-Config Auto-Discovery**: Erkennt das Thereye ER-SC08 Gerät automatisch über `device_id`, Hersteller/Modell (`Thereye` / `ER-SC08`), `tuya_local` oder optionales `entity_prefix`.
- **Interaktive ER-SC08 SVG-Illustration**:
  - Animiert das Siebgitter bei Reinigung (`cleaning`) / Glätten (`flattening`) / Leeren (`emptying`).
  - Hebt den Abfallbehälter rot hervor, wenn `garbage_box_full` aktiv ist oder `Waste bin misplaced` (DP 22 Code 8) gemeldet wird.
  - Sanftes Aufleuchten bei `cat_in` / `cat_inside`.
  - Klick auf Trommel oder Abfallbehälter öffnet den jeweiligen Home Assistant `more-info` Dialog.
- **Status-Badge & Schnellkacheln**:
  - Rundes Status-Badge (OK / Voll / Behälter / Störung / Katze drin / Reinigt).
  - Kindersicherung (`child_lock`) umschaltbar.
  - Einstellungs-Panel für alle Konfigurations-Entitäten.
- **Aktionsleiste**: `Clean`, `Flatten`, `Empty` (Standardmäßig mit Sicherheitsabfrage vor `Empty`).
- **Tageswerte (`Daily Record`)**: Katzengewicht (`kg`/`lb`, 3 Nachkommastellen bei `kg`), Besuche heute, letzte Dauer + optionaler Gesamtzähler (`clean_count`).
- **Aktivitätsverlauf (`Activity Timeline`)**: Lädt Zustandswechsel von `running_status` (WebSocket `history/history_during_period`, Fallback REST `history/period`) und hängt Live-Übergänge direkt an.
- **Zweisprachig & Theme-fähig**: `de` / `en` (`auto`) und `light` / `dark` (`auto`).

## Installation (HACS)

1. HACS → Benutzerdefinierte Repositories → `https://github.com/vitals5/litterbox-card` hinzufügen (Kategorie: **Dashboard** / **Lovelace**).
2. **Litterbox Card** installieren.
3. Karte zum Dashboard hinzufügen:

```yaml
type: custom:litterbox-card
```

## Erweiterte YAML-Konfiguration

```yaml
type: custom:litterbox-card
title: ER-SC08
theme: auto # auto | light | dark
language: auto # auto | de | en
confirm_empty: true
confirm_calibration: true
show_clean_count: true
show_factory_reset: false
timeline_hours: 24
timeline_limit: 6
# Optional falls mehrere Geräte vorhanden sind:
# device_id: abcdef123456
# entity_prefix: cat_litter_box
# sections:
#   header: true
#   status_row: true
#   alerts: true
#   hero: true
#   actions: true
#   daily_record: true
#   timeline: true
# entities:
#   cat_weight: sensor.cat_litter_box_cat_weight
```

## Unterstützte Entitäten (`thereye_ersc08_catlitterbox.yaml`)

| Rolle | Domain | DP | Override-Key |
| --- | --- | --- | --- |
| Running status | `sensor` | 116 | `running_status` |
| Clean mode | `sensor` | 105 | `clean_mode` |
| Cat weight | `sensor` | 6 | `cat_weight` |
| Excretion times today | `sensor` | 7 | `excretion_times_today` |
| Last excretion duration | `sensor` | 8 | `last_excretion_duration` |
| Clean count | `sensor` | 111 | `clean_count` |
| Garbage box full | `binary_sensor` | 21 | `garbage_box_full` |
| Excessive clean times | `binary_sensor` | 21 | `excessive_clean_times` |
| Cleaning | `binary_sensor` | 21 | `cleaning` |
| No weight | `binary_sensor` | 21 | `no_weight` |
| Problem / Fault | `binary_sensor` | 22 | `problem` |
| Clean | `button` | 101 | `clean` |
| Flatten | `button` | 102 | `flatten` |
| Empty | `button` | 103 | `empty` |
| Factory reset | `button` | 23 | `factory_reset` |
| Child lock | `lock` | 104 | `child_lock` |
| Delay clean time | `number` | 5 | `delay_clean_time` |
| Entry height | `number` | 112 | `entry_height` |
| Kitten mode | `switch` | 118 | `kitten_mode` |
| Entry sensor | `switch` | 109 | `entry_sensor` |
| Beep sound | `switch` | 106 | `beep_sound` |
| Silent mode | `switch` | 113 | `silent_mode` |
| Silent mode start | `time` | 114 | `silent_mode_start` |
| Silent mode end | `time` | 115 | `silent_mode_end` |
| Weight unit | `select` | 119 | `weight_unit` |
| Scale calibration | `switch` | 117 | `scale_calibration` |

## Lokale Entwicklung & Vorschau

```bash
npm install
npm run dev      # Öffnet interaktive Demo mit Szenarien (Standby, Cleaning, Bin Full, Fault, Dark Mode, DE/EN)
npm run check    # ESLint + TypeScript + Vitest + Production Build
```
