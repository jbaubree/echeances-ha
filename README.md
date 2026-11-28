# Échéances — Home Assistant integration

Personal deadline reminders stored inside Home Assistant, with actionable push notifications. Replaces the FastAPI standalone app with a native HA custom integration and a dedicated sidebar panel.

**Status**: v0.1.0 — in active development. Install docs will land in a later phase.

## What it does

- Stores échéances (name, due date, amount, category, optional recurrence) in HA's own `.storage/`
- Exposes 4 summary sensors (`sensor.echeances_next`, `sensor.echeances_overdue_count`, `sensor.echeances_upcoming_7d_count`, `binary_sensor.echeances_has_overdue`) for automations
- Exposes 6 services (`echeances.add`, `.update`, `.delete`, `.renew`, `.snooze`, `.test_notification`)
- Daily scheduler checks at a configurable hour, pushes reminders at J-30, J-7, and daily when overdue
- Actionable notifications on the phone (Renouveler / Marquer payé / Reporter 7j / Ouvrir) via the HA companion app
- Dedicated sidebar tab for CRUD (Lit web component, HA-themed)

## Design

See [`docs/superpowers/specs/2026-11-28-echeances-ha-integration-design.md`](docs/superpowers/specs/2026-11-28-echeances-ha-integration-design.md) for the full architecture and decisions log.
