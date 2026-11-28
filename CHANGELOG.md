# Changelog

## [0.1.0] - 2026-11-28

Initial release. Replaces a standalone FastAPI app with a native Home
Assistant custom integration.

### Added

- **Sidebar panel** (`panel_custom` + Lit web component, 63 KB bundle).
  Lists échéances with search / sort / filter controls; `+` button opens
  a create modal; row click opens an edit modal; `⋮` per-row menu
  exposes *Modifier* / *Renouveler* / *Reporter 7j* / *Supprimer* (with
  a confirm step for delete). Deep link `/echeances?id=<uuid>` opens
  the edit dialog automatically — the target of the notifications' *Ouvrir*
  button.
- **Four summary sensors**:
  - `sensor.echeances_next` — days until the next due date, with full
    attributes (name, due_date, amount, category, id, recurrence).
  - `sensor.echeances_overdue_count` — count, plus `ids` list.
  - `sensor.echeances_upcoming_7d_count` — count within J+0..J+7.
  - `binary_sensor.echeances_has_overdue` — `on`/`off` flag.
- **Six services**, all with `supports_response: OPTIONAL`:
  - `echeances.add` / `echeances.update` / `echeances.delete`
  - `echeances.renew` (advances due_date by one recurrence period)
  - `echeances.snooze` (advances due_date by N days unconditionally)
  - `echeances.test_notification` (fake J-7 push to verify the notify
    service + action buttons end-to-end; uses a reserved UUID so the
    action handler short-circuits).
- **Six WebSocket commands** (`echeances/list` + the five mutations)
  with an `echeances_updated` bus event fired after every mutation.
- **Daily scheduler** (`async_track_time_change` at a configurable
  hour) sends reminders at J-30, J-7, and daily when overdue.
  `reminder_days` list is editable; an in-memory + persisted
  `notification_log` dedups so a same-day HA restart doesn't fire
  duplicates.
- **Actionable notifications**: push payload carries `Renouveler` /
  `Marquer payé` / `Reporter 7j` / `Ouvrir` buttons. Action events on
  `mobile_app_notification_action` route to the corresponding
  `echeances.*` service via the tag.
- **Config + options flow**: pick a `notify.mobile_app_*` entity, set
  the check hour, and the reminder-day list. Editable later; options
  change triggers an integration reload.
- **Storage**: HA's own `homeassistant.helpers.storage.Store` with
  `atomic_writes=True` — included in HA's native backups, no extra
  persistence layer.

### Tested

- 136 tests, 96% coverage on the backend.
- Covers models, Store, config flow, services, sensors, scheduler,
  notifications (payload + action routing), WebSocket API, and panel
  registration.

### Requirements

- Home Assistant 2024.11.0 or newer (for the OptionsFlow auto-injected
  `config_entry` property and `async_register_static_paths`).
- Python 3.12+ (matches HA 2024.11+'s baseline).
