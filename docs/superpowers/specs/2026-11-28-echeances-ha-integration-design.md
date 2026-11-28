# Échéances — Home Assistant custom integration (rewrite)

- **Date**: 2026-11-28
- **Status**: Approved (design)
- **Supersedes**: the FastAPI standalone app at `~/Projets/echeances/`
- **Target repo**: `~/Projets/echeances-ha/` (new, local-only, to be pushed to GitHub for HACS install)

## Context

The current app is a self-hosted FastAPI service (`~/Projets/echeances/`) that stores personal deadlines (`échéances`) in SQLite, runs an APScheduler daily check, and pushes reminders through Home Assistant's `notify.mobile_app_*` service via the HA REST API. It's exposed publicly at `echeances.jbaubree.fr` behind nginx + Let's Encrypt + HTTP Basic Auth on jbserver (HA Container on the same host).

The deployment pile (DNS, port-forwarding, cert renewal, nginx reverse-proxy, Basic Auth, Docker Compose) is heavy for a single-user tool, and the app is "near HA" without being integrated into it: HA has no entities, no automation hooks, and notifications are fire-and-forget (no "Renew" button on the lock screen).

The user wants a complete rewrite as a native Home Assistant custom integration with a dedicated sidebar panel.

## Goals

1. Fully native HA experience: integration + sidebar tab + entities + services.
2. Actionable notifications: `Renouveler` / `Marquer payé` / `Reporter 7j` / `Ouvrir` buttons directly on the push notification.
3. Entities usable in automations: a handful of **summary** sensors (not one per échéance).
4. HACS-ready packaging from day one (custom repository install, publishable later).
5. Decommission the entire public-exposure pile (`echeances.jbaubree.fr`, nginx, certbot, Basic Auth, Freebox port-forwarding).

## Non-goals

- Multi-user support, authentication beyond HA's own.
- Multi-device notifications in v1 (single `notify.mobile_app_*` target; multi-target deferred).
- Catch-up of notifications missed while HA was down.
- Migration of existing SQLite data (user chose start-fresh — ~20 échéances to re-enter manually).
- Frontend i18n in v1 (French-only; `strings.json` scaffolded for later).
- Published HACS listing (v1 stays as a custom repository on the user's own GitHub).

## Architecture

### 1. Repo layout

Single-repo custom integration, HACS-ready, versioned at `~/Projets/echeances-ha/`:

```
echeances-ha/
├── custom_components/
│   └── echeances/
│       ├── __init__.py          # Setup entry, services/sensors/panel registration
│       ├── manifest.json        # domain=echeances, version, deps, iot_class=local_push
│       ├── config_flow.py       # notify service + daily-check hour + reminder_days
│       ├── const.py             # DOMAIN, defaults, event names, action prefixes
│       ├── store.py             # Wrapper around homeassistant.helpers.storage.Store
│       ├── models.py            # Echeance / Recurrence dataclasses + compute_next_date
│       ├── services.py          # echeances.add/update/delete/renew/snooze/test_notification
│       ├── sensor.py            # Summary sensors
│       ├── binary_sensor.py     # echeances_has_overdue
│       ├── scheduler.py         # async_track_time_change daily
│       ├── notifications.py     # Payload build + mobile_app_notification_action listener
│       ├── websocket_api.py     # echeances/list, create, update, delete, renew, snooze
│       ├── panel.py             # panel_custom registration
│       ├── strings.json         # UI strings (config flow, services)
│       ├── services.yaml        # Service schemas for Dev Tools
│       └── www/
│           └── echeances-panel.js  # Bundled Lit panel
├── frontend/
│   ├── src/
│   │   ├── echeances-panel.ts
│   │   ├── components/{echeances-list,echeance-row,echeance-dialog,echeance-form,status-chip}.ts
│   │   └── utils/{ws-client,date-helpers}.ts
│   ├── package.json             # lit + typescript + rollup
│   └── rollup.config.js
├── scripts/
│   └── build-panel.sh           # npm build + copy bundle to custom_components/echeances/www/
├── tests/                       # pytest-homeassistant-custom-component
│   ├── test_models.py
│   ├── test_store.py
│   ├── test_services.py
│   ├── test_websocket_api.py
│   ├── test_scheduler.py
│   ├── test_notifications.py
│   └── test_config_flow.py
├── docs/superpowers/specs/      # This design doc + future ones
├── hacs.json                    # HACS metadata
├── info.md                      # Rendered by HACS at install
├── README.md                    # User-facing install/config/usage
└── pyproject.toml               # Dev deps (pytest, homeassistant, ruff)
```

Install path on target HA: HACS → Custom repositories → GitHub URL → Install → HA restart.

### 2. Data model & persistence

Storage: `homeassistant.helpers.storage.Store` (atomic JSON writes in `<config>/.storage/echeances`). No SQLite. Single store key, contains all échéances.

```json
{
  "version": 1,
  "minor_version": 1,
  "key": "echeances",
  "data": {
    "echeances": [
      {
        "id": "<uuid4>",
        "name": "Assurance voiture",
        "category": "Assurance",
        "due_date": "2026-03-15",
        "amount": 420.50,
        "note": "Prélèvement auto le 15",
        "recurrence": { "value": 1, "unit": "years" },
        "created_at": "2026-11-28T14:02:11+00:00",
        "updated_at": "2026-11-28T14:02:11+00:00"
      }
    ]
  }
}
```

Python dataclasses (`models.py`):

```python
@dataclass(frozen=True)
class Recurrence:
    value: int      # > 0
    unit: str       # "months" | "years"

@dataclass(frozen=True)
class Echeance:
    id: str                              # UUID4
    name: str
    category: Optional[str]
    due_date: date
    amount: Optional[float]
    note: Optional[str]
    recurrence: Optional[Recurrence]
    created_at: datetime
    updated_at: datetime
```

Key decisions:

- **UUID4 IDs** (stdlib `uuid.uuid4`), not auto-incremented ints. Chronological ordering uses `created_at`, not the ID.
- **No `renewals` history table** in v1 (YAGNI; deferred to a store migration when a "History" view is added).
- **Store versioning**: start at `v1.1`, with `async_migrate_func` stub in place so future field additions bump `minor_version` and run a patch.
- `compute_next_date(current, recurrence)` ported from current `models.py`.
- Recurrence validation (`value > 0`, `unit in {"months","years"}`) ported from current `_validate_recurrence`.

### 3. Entities & services

**Entities** (exposed by the single config entry, no fake `DeviceInfo`):

| Entity ID | Type | State | Attributes | Unit |
|---|---|---|---|---|
| `sensor.echeances_next` | sensor | days until next due date (int, negative if overdue; `unknown` if zero échéances) | `name`, `due_date`, `amount`, `category`, `id`, `recurrence` | `days` |
| `sensor.echeances_overdue_count` | sensor | count of échéances with `due_date < today` | `ids: list[str]` | — |
| `sensor.echeances_upcoming_7d_count` | sensor | count of échéances in J+0..J+7 | `ids: list[str]` | — |
| `binary_sensor.echeances_has_overdue` | binary_sensor | `on` / `off` | — | — |

- `sensor.echeances_next` carries `state_class: measurement`.
- Counter sensors have no `state_class` (gauges, not stats-worthy).
- Sensors refresh on an internal `echeances_data_changed` dispatcher signal (emitted after every mutation) and once a day via the scheduler (so "days until" stays accurate). No polling.

**Services** (`services.yaml` schemas for Dev Tools autocomplete):

| Service | Fields | Effect | Response |
|---|---|---|---|
| `echeances.add` | `name` (req), `due_date` (req), `category?`, `amount?`, `note?`, `recurrence_value?`, `recurrence_unit?` | Create échéance | `{id, echeance}` |
| `echeances.update` | `id` (req), partial fields | Patch update (only provided fields change) | `{echeance}` |
| `echeances.delete` | `id` (req) | Delete | `{success}` |
| `echeances.renew` | `id` (req) | Advance due_date by one recurrence period; errors if not recurrent | `{echeance}` |
| `echeances.snooze` | `id` (req), `days` (default 7) | Advance due_date by N days unconditionally | `{echeance}` |
| `echeances.test_notification` | — | Send a fake J-7 notification to verify the notify path + action buttons | `{sent}` |

- All mutating services use `supports_response` so automations can chain.
- Reads go through WebSocket commands, not services (per HA convention).
- Validation via `voluptuous` schemas registered at service registration; schema errors raise `ServiceValidationError`.

### 4. Scheduler & notifications

**Scheduler** (`scheduler.py`):

- `async_track_time_change(hass, _run_checks, hour=<cfg>, minute=0, second=0)` — default `09:00`, configurable via config flow options (changing it reloads the integration).
- On fire: load échéances from Store, compute `delta = (due_date - today).days` for each, send notification if `delta in reminder_days` or `delta < 0`.
- `reminder_days` config option, default `[30, 7]`. Changing it = options flow, no code touch.
- **Deduplication**: in-memory dict `{id: last_notified_date}` persisted via a secondary Store key. If `(id, delta_class)` already notified today → skip. Protects against double-fires on same-day HA restarts.
- **No catch-up**: notifications missed while HA was down are not replayed.

**Notification payload** (sent via `hass.services.async_call("notify", "<configured_service>", payload)`):

```python
{
  "title": "J-7 : Assurance voiture",                 # emoji + prefix per severity
  "message": "Dans 7 jours (15/03/2026) — 420,50 €",
  "data": {
    "tag": "echeance_<uuid>",                          # dedup on device, replaces prior
    "group": "echeances",                              # Android: groups all échéances notifs
    "url": "/echeances?id=<uuid>",                     # deep link into panel
    "actions": [
      # branches on type (recurrent/one-shot) + status (overdue or not)
      {"action": "ECHEANCES_RENEW",  "title": "Renouveler"},     # recurrent only
      {"action": "ECHEANCES_PAID",   "title": "Marquer payé"},   # one-shot only
      {"action": "ECHEANCES_SNOOZE", "title": "Reporter 7j"},    # overdue only
      {"action": "ECHEANCES_OPEN",   "title": "Ouvrir"}
    ]
  }
}
```

Severity rules (ported from current `scheduler.py`):

- `delta == 30`: title `J-30 : <name>`, informational.
- `delta == 7`: title `⚠️ J-7 : <name>`, warning.
- `delta < 0`: title `🔴 En retard : <name>`, red, repeated daily.

**Action routing** (`notifications.py`):

- Listener on `hass.bus.async_listen("mobile_app_notification_action", _handle_action)`.
- Tag parsing: `"echeance_<uuid>"` → extract UUID.
- Dispatch:
  - `ECHEANCES_RENEW` → `echeances.renew` service call
  - `ECHEANCES_PAID` → `echeances.delete` service call
  - `ECHEANCES_SNOOZE` → `echeances.snooze` service call (days=7)
  - `ECHEANCES_OPEN` → noop in backend (mobile app opens `url` from payload)
- Prefix `ECHEANCES_` on action IDs to avoid collisions with other integrations.
- If action's échéance no longer exists → log warning, send correction notif ("L'échéance n'existe plus").

**Single notify target in v1**: config flow asks for one `notify.mobile_app_*` entity. Multi-device deferred.

### 5. Sidebar panel (Lit frontend)

**Panel registration** (`panel.py`, at setup):

```python
hass.http.register_static_path(
    "/echeances-panel.js",
    str(Path(__file__).parent / "www" / "echeances-panel.js"),
    cache_headers=False,
)
frontend.async_register_built_in_panel(
    hass,
    component_name="custom",
    sidebar_title="Échéances",
    sidebar_icon="mdi:calendar-clock",
    frontend_url_path="echeances",
    config={"_panel_custom": {
        "name": "echeances-panel",
        "module_url": "/echeances-panel.js",
        "embed_iframe": False,
        "trust_external": False,
    }},
    require_admin=False,
)
```

Result: sidebar tab "Échéances" at `https://<ha>/echeances`.

**WebSocket API** (`websocket_api.py`), 5 commands + 1 event:

| Command | Payload | Response |
|---|---|---|
| `echeances/list` | — | `{echeances: [...]}` |
| `echeances/create` | échéance fields | `{echeance}` |
| `echeances/update` | `id` + partial fields | `{echeance}` |
| `echeances/delete` | `id` | `{success}` |
| `echeances/renew` | `id` | `{echeance}` |
| `echeances/snooze` | `id`, `days` | `{echeance}` |

- `echeances_updated` event fired on every mutation; panel subscribes and refreshes.
- Auth inherited from HA websocket session; no tokens handled by the frontend.
- Schemas via `voluptuous`, errors returned as standard HA WS error frames.

**Frontend structure** (`frontend/src/`):

```
echeances-panel.ts        # <echeances-panel> root: layout, initial load, global state
components/
  echeances-list.ts       # List, sort, filter, search
  echeance-row.ts         # Row: status chip + name + category + date + amount + ⋮ menu
  echeance-dialog.ts      # ha-dialog modal; piloted by mode: create | edit | confirm-delete
  echeance-form.ts        # Form fields inside the dialog
  status-chip.ts          # Chip = color + text (daltonism-safe): "En retard" / "J-7" / "J-30+" / "Futur"
utils/
  ws-client.ts            # Typed wrapper around hass.connection.sendMessagePromise
  date-helpers.ts         # formatDaysRemaining, formatDate
```

UX decisions:

- **Single-page modal workflow**: list + modal overlay, no page navigation.
- Default sort: `due_date asc`. Top bar: search box (name/category) + sort dropdown + toggle "hide futures > 30d".
- Row click → edit modal. Floating `+` bottom-right → create modal.
- Delete confirmation: secondary inline `ha-dialog`, not a page redirect.
- Deep link: `?id=<uuid>` opens modal for that échéance on `connectedCallback`.
- Empty state: centered illustration + CTA button "Ajouter ta première échéance".

Theming:

- CSS variables only (`--primary-color`, `--text-primary-color`, `--card-background-color`, `--warning-color`, `--error-color`) — follows user's HA theme automatically.
- `ha-*` components (dialog, textfield, select, icon-button, snackbar) imported from the HA frontend at runtime, not bundled — target bundle size ~10-20 KB gzipped.

Build:

- `frontend/` is a TypeScript + Lit + Rollup setup. `scripts/build-panel.sh` runs `npm run build` and copies the ESM bundle into `custom_components/echeances/www/echeances-panel.js`.
- The built bundle is checked into git (no CI build pipeline in v1).

Internationalization:

- French-only hardcoded strings in v1. `strings.json` (backend) exists for config-flow strings only.
- A future HACS publication would migrate frontend strings to `hass.localize()` + `translations/{fr,en}.json`.

### 6. Error handling & testing

**Backend errors**:

- Schema validation → `ServiceValidationError` with FR message.
- Business errors (renew on non-recurrent, unknown id) → `HomeAssistantError` with FR message.
- Scheduler notification failures: per-échéance `try/except`, log at `ERROR`, fire `echeances_notification_failed` event on the bus.
- Notification-action handler: unknown action → log warning, ignore. Missing échéance → log + correction notif.

**Frontend errors**:

- WS disconnect: HA frontend handles retry; the panel displays a reconnect banner via `hass.connected`.
- Server-side validation errors: inline per-field messages in the form.
- Other errors: `ha-snackbar` toast. No native `alert()`.

**Logging**:

- `_LOGGER = logging.getLogger(__name__)` per module.
- INFO at setup + per notification sent.
- WARNING for invalid user actions.
- ERROR for technical failures.
- DEBUG off by default; toggleable from the integration UI.

**Testing stack**: `pytest` + `pytest-asyncio` + `pytest-homeassistant-custom-component`.

**Coverage**:

| Test file | Scope |
|---|---|
| `test_models.py` | Dataclasses + `compute_next_date` edge cases (ported from current app, 100% coverage target). |
| `test_store.py` | Read/write Store, migration stub path. |
| `test_services.py` | Each service: happy path + validation errors + business errors. Verify sensor state updates. |
| `test_websocket_api.py` | Each command via `hass_ws_client`. |
| `test_scheduler.py` | Freeze time, assert correct notifications fired, dedup works. Ported + enriched from current `test_scheduler.py`. |
| `test_notifications.py` | Payload build per type/status; action routing. |
| `test_config_flow.py` | Nominal flow, options flow, validation errors. |

**Not auto-tested**:

- Frontend (Lit components). Manual smoke checked on the jbserver HA after each frontend rebuild.
- Real HA render (HA companion app on phone). Manual.

**Manual smoke checklist** (in `README.md`) post-install: HACS install → add échéance via panel → verify 4 sensors → run `echeances.renew` from Dev Tools → run `echeances.test_notification` and verify action buttons return correctly.

### 7. Deprecation of the current FastAPI app

Overlap-then-cutover, not big-bang.

**J0** — new integration installed on jbserver HA via HACS custom repo, config flow completed, sensors visible. Old FastAPI app still running in parallel; both send notifications.

**J0 → J+7** — user re-enters échéances in the new panel (start-fresh validated). Both systems run in parallel for ~1 week to validate:

- Sidebar loads correctly on desktop + HA companion mobile.
- Actionable notifications arrive and buttons work round-trip.
- At least one J-7 or J-30 reminder fires through the new integration.

**J+7 (post-validation) — decommission checklist**:

| Item | Action |
|---|---|
| Container Docker `echeances` on jbserver | `docker compose down && docker image rm echeances` |
| `~/echeances/` on jbserver (Docker volume) | Archive `data/echeances.db` elsewhere, then `rm -rf ~/echeances/` |
| DNS `echeances.jbaubree.fr` (OVH) | Keep or remove — HA Cloud / Tailscale / VPN already covers external access |
| Freebox port-forwarding TCP 80 / 443 | Remove both rules (unless other services need them) |
| Let's Encrypt cert | `sudo certbot delete --cert-name echeances.jbaubree.fr` |
| nginx config | `sudo rm /etc/nginx/sites-enabled/echeances.conf` + `nginx -s reload` |
| Basic auth file | `sudo rm /etc/nginx/.htpasswd-echeances` |
| `.env` on jbserver (HA_URL/HA_TOKEN/HA_NOTIFY_SERVICE) | No longer needed — integration lives inside HA |

**Old repo** `~/Projets/echeances/`:

- Not deleted immediately. Kept read-only for a few weeks for reference.
- Final commit on `main`: README replaced with a stub pointing to `echeances-ha` and marking the repo as archived.
- If pushed to GitHub, archive via `gh repo archive`.

**Ported, not thrown away**:

- `compute_next_date` + recurrence validation from `models.py`.
- J-30 / J-7 / overdue classification from `scheduler.py`.
- `_validate_recurrence` rules from `routes.py`.
- `test_models.py` and `test_scheduler.py` (imports + fixtures adapted).

**Deleted outright**:

- FastAPI, uvicorn, APScheduler, jinja2, python-multipart, HTML templates, HTTP CRUD routes, `Dockerfile`, `docker-compose.yml`, `nginx/`, `.env.example`, Basic Auth, the public-HTTPS deployment sections of the README.
- Estimated ~600 lines of Python + ~200 lines of HTML/CSS.

## Decision log (key calls, with rationale)

| Decision | Rationale |
|---|---|
| HA custom integration (not an add-on) | Add-ons tied to HAOS/Supervised, and target install is HA Container on jbserver. Integration works on any install, native entities, HACS-distributable. |
| Summary sensors only (not one per échéance) | Avoids entity-registry pollution + entity_id instability on rename/delete. 4 summary sensors cover all realistic automation use cases; a specific échéance can still be targeted via `{{ state_attr('sensor.echeances_next', 'id') == 'X' }}`. |
| UUID4 IDs | Stdlib, no external dependency. Chronological ordering uses `created_at`, so ULID's main advantage is moot here. |
| HA `Store` (JSON), not SQLite | Volumetry is ≤ ~100 échéances. Store is the HA-native tool, atomic writes, backed up by HA's own backup system. SQLite adds async wrapping, a second persistence layer, and no benefit at this scale. |
| WebSocket for panel ↔ backend, not REST | Auth inherited from HA session, voluptuous validation reusable, no tokens in frontend. Services stay for mutations invokable from automations; reads go through WS commands. |
| Actionable notifications with `ECHEANCES_*` prefix | Biggest UX win over current app. Prefix avoids collisions with other integrations emitting mobile_app actions. |
| Frontend in Lit + TypeScript, bundle checked-in | Lit is what HA itself uses; `ha-*` components integrate naturally. Bundle in git = zero CI setup for a personal project. |
| French-only i18n v1 | Single user, YAGNI. `strings.json` scaffolded for later HACS publication. |
| Start fresh (no DB migration) | ~20 échéances, fast manual re-entry, forces cleanup of stale ones. |
| New repo `~/Projets/echeances-ha/` | Clean history, clear break with FastAPI version. Old repo kept read-only for reference. |
| HACS-ready from day one (custom repo install, not official listing) | Low cost upfront, enables publication later without a second rewrite. Official HACS listing deferred (would require strict tests, EN README, release GH Actions). |
| Single notify target v1 | Single user. Multi-device adds options-flow complexity for a need that doesn't exist yet. |
| No notification catch-up on HA restart | Edge case, extra complexity. If a reminder is missed, it fires the next day (overdue path). |
| Decommission everything public | Nginx + certbot + Basic Auth + port-forwarding + DNS is a heavy pile for a single-user tool. HA's own HTTPS access (via Tailscale / Nabu Casa / VPN) replaces it. |

## Out of scope / future work

- Multi-device notifications (list of `notify.*` services).
- Notification catch-up on HA restart.
- `renewals` history table + a "History" view in the panel.
- Frontend i18n (`hass.localize()` + `translations/{fr,en}.json`).
- Official HACS listing (strict validation, EN README, release automation).
- Playwright smoke test for the frontend.
- A "monthly total due" sensor.
- Automation blueprint shipped with the integration (user-customizable thresholds).
- Public panel exposure via a reverse-proxy on nginx (not needed given HA's own external-access options).
