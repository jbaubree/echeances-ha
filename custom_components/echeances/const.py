"""Constants for the Échéances integration."""

from __future__ import annotations

DOMAIN = "echeances"

# Config flow / options flow keys
CONF_NOTIFY_SERVICE = "notify_service"
CONF_CHECK_HOUR = "check_hour"
CONF_REMINDER_DAYS = "reminder_days"

DEFAULT_CHECK_HOUR = 9
DEFAULT_REMINDER_DAYS = [30, 7]

# Internal dispatcher signal: sensors listen to it to refresh after mutations.
SIGNAL_DATA_CHANGED = f"{DOMAIN}_data_changed"

# Bus events fired by the integration.
EVENT_UPDATED = f"{DOMAIN}_updated"
EVENT_NOTIFICATION_SENT = f"{DOMAIN}_notification_sent"
EVENT_NOTIFICATION_FAILED = f"{DOMAIN}_notification_failed"

# Mobile app action IDs. Prefixed to avoid collisions with other integrations.
ACTION_RENEW = "ECHEANCES_RENEW"
ACTION_PAID = "ECHEANCES_PAID"
ACTION_SNOOZE = "ECHEANCES_SNOOZE"
ACTION_OPEN = "ECHEANCES_OPEN"

# Notification tag prefix (dedup on device).
NOTIFICATION_TAG_PREFIX = "echeance_"

# Store.
STORE_KEY = DOMAIN
STORE_VERSION = 1
STORE_MINOR_VERSION = 1
NOTIFICATION_LOG_STORE_KEY = f"{DOMAIN}_notification_log"

# Reserved UUID used by echeances.test_notification to short-circuit the
# action handler without mutating a real échéance.
TEST_NOTIFICATION_UUID = "00000000-0000-0000-0000-000000000000"
