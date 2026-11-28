# Échéances

Personal deadline reminders stored inside Home Assistant, with actionable push notifications.

## Features

- Store échéances with name, due date, amount, category, optional recurrence (months / years)
- 4 summary sensors for automations (next deadline, overdue count, upcoming 7d count, has-overdue flag)
- 6 services (add / update / delete / renew / snooze / test_notification)
- Dedicated sidebar panel for CRUD
- Daily reminders at J-30, J-7, and recurring when overdue
- Actionable notifications: tap **Renouveler** / **Marquer payé** / **Reporter 7j** / **Ouvrir** directly on the notification

## After install

Settings → Devices & Services → Add Integration → Échéances → pick your mobile notification service → done. The "Échéances" tab appears in the sidebar.
