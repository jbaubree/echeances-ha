# Échéances — Home Assistant integration

Personal deadline reminders stored inside Home Assistant, with actionable push notifications and a dedicated sidebar panel.

**Status**: v0.1.0 — active development.

## Features

- Sidebar tab **"Échéances"** (Lit web component, HA-themed) for CRUD on your deadlines
- 4 summary sensors you can wire into automations
- 6 services callable from Dev Tools, scripts, blueprints
- Daily scheduler pushes reminders at **J-30**, **J-7**, and daily when overdue
- **Actionable push notifications**: tap *Renouveler* / *Marquer payé* / *Reporter 7j* / *Ouvrir* right on the lock screen — no need to open the app
- Stores data in HA's own `.storage/` (atomic JSON writes, included in HA's native backups)
- 100% local, no external dependency

## Install

### Via HACS (recommended)

1. HACS sidebar → ⋮ (top-right) → **Custom repositories**
2. URL: `https://github.com/jbaubree/echeances-ha` · Category: **Integration** → **Add**
3. HACS lists "Échéances" → **Download** → **Restart HA**
4. Settings → Devices & Services → Add Integration → **Échéances**

### Manual (no HACS)

```bash
# On the host that runs the HA Container:
cp -r custom_components/echeances <ha-config>/custom_components/
docker restart <ha-container>
```

Then in the UI: Settings → Devices & Services → Add Integration → **Échéances**.

## Configuration

The config flow asks three questions:

- **Service de notification mobile** — pick one of your `notify.mobile_app_*` entities (the HA Companion app registers one per device)
- **Heure du contrôle quotidien** — hour (0–23) when the scheduler sweeps; default 9
- **Jours de rappel avant échéance** — e.g. `30, 7` fires a push at J-30 and J-7. Overdue échéances get a push every day regardless of this list.

All editable later via the integration's "Configurer" button (the integration reloads to pick up the change).

## Entities

| Entity | State | Attributes |
|---|---|---|
| `sensor.echeances_next` | days until the earliest due date (negative if overdue, `unknown` if empty) | `name`, `due_date`, `amount`, `category`, `id`, `recurrence` |
| `sensor.echeances_overdue_count` | count of overdue échéances | `ids` |
| `sensor.echeances_upcoming_7d_count` | count due within 7 days (J+0 to J+7 inclusive) | `ids` |
| `binary_sensor.echeances_has_overdue` | `on` if any overdue, `off` otherwise | — |

## Services

All services return a response — use `response_variable: foo` in scripts / automations to capture it.

```yaml
# Create (returns {id, echeance})
service: echeances.add
data:
  name: Assurance voiture
  due_date: "2027-03-15"
  category: Assurance
  amount: 420.5
  recurrence_value: 1
  recurrence_unit: years

# Patch update — only provided fields change (returns {echeance})
service: echeances.update
data:
  id: <uuid>
  amount: 435.0

# Advance due_date by one recurrence period (returns {echeance}; errors if non-recurrent)
service: echeances.renew
data:
  id: <uuid>

# Advance due_date by N days unconditionally (default 7; returns {echeance})
service: echeances.snooze
data:
  id: <uuid>
  days: 7

# Delete (returns {success: true})
service: echeances.delete
data:
  id: <uuid>

# Send a fake J-7 notification to verify the notify service + action buttons
service: echeances.test_notification
```

`services.yaml` ships the full schema; Dev Tools autocompletes every field.

## Actionable notifications

When a reminder fires, the push payload includes action buttons:

- **Renouveler** (recurrent échéances) — calls `echeances.renew` → next period
- **Marquer payé** (one-shot échéances) — calls `echeances.delete`
- **Reporter 7j** (overdue only) — calls `echeances.snooze` with `days=7`
- **Ouvrir** (always) — deep-links to `/echeances?id=<uuid>` in the HA Companion app

Tap any button on the lock screen; the action lands straight on HA without opening the app.

## Automation examples

```yaml
# Red LED on the Nanoleaf whenever something is overdue
- trigger:
    platform: state
    entity_id: binary_sensor.echeances_has_overdue
    to: "on"
  action:
    service: light.turn_on
    target:
      entity_id: light.nanoleaf
    data:
      color_name: red

# Morning TTS summary if anything is due within a week
- trigger:
    platform: time
    at: "08:00:00"
  condition:
    condition: numeric_state
    entity_id: sensor.echeances_upcoming_7d_count
    above: 0
  action:
    service: tts.cloud_say
    data:
      entity_id: media_player.kitchen
      message: >
        Il y a {{ states('sensor.echeances_upcoming_7d_count') }}
        échéance(s) dans la semaine. La prochaine est
        « {{ state_attr('sensor.echeances_next', 'name') }} »
        dans {{ states('sensor.echeances_next') }} jour(s).
```

## Development

```bash
# Backend: tests + lint
uv sync
uv run pytest -v
uv run ruff check custom_components/

# Frontend: rebuild the Lit bundle (checked in at custom_components/echeances/www/)
bash scripts/build-panel.sh

# Optional: deploy to a HA Container on a remote host
# (edit scripts/deploy-to-jbserver.sh for your hostname + config path)
bash scripts/deploy-to-jbserver.sh --build
```

Architecture, data model, decisions log: see [`docs/superpowers/specs/`](docs/superpowers/specs/).

## License

MIT.
