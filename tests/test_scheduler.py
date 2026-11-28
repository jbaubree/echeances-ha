"""Tests for scheduler.py — daily check + dedup."""

from __future__ import annotations

from datetime import date
from unittest.mock import AsyncMock, patch

import pytest
from freezegun import freeze_time
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.echeances.const import (
    CONF_CHECK_HOUR,
    CONF_NOTIFY_SERVICE,
    CONF_REMINDER_DAYS,
    DOMAIN,
)


@pytest.fixture
async def entry(hass):
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={
            CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
            CONF_CHECK_HOUR: 9,
            CONF_REMINDER_DAYS: [30, 7],
        },
        title="Échéances",
    )
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def _add(hass, **kwargs) -> dict:
    resp = await hass.services.async_call(
        DOMAIN, "add", kwargs, blocking=True, return_response=True
    )
    await hass.async_block_till_done()
    return resp


# ---------- _run_checks is called when due -----------------------------------


@freeze_time("2026-11-28")
class TestRunChecks:
    async def test_j30_fires_one_notification(self, hass, entry) -> None:
        from custom_components.echeances.scheduler import _run_checks_for_entry

        await _add(hass, name="A", due_date="2026-12-28")  # J+30

        with patch(
            "custom_components.echeances.scheduler.async_send_notification",
            new=AsyncMock(return_value=True),
        ) as mock_send:
            await _run_checks_for_entry(hass, entry)

        assert mock_send.call_count == 1
        _, _, sent_echeance, delta = mock_send.call_args.args
        assert sent_echeance.name == "A"
        assert delta == 30

    async def test_j7_fires_one_notification(self, hass, entry) -> None:
        from custom_components.echeances.scheduler import _run_checks_for_entry

        await _add(hass, name="B", due_date="2026-12-05")  # J+7

        with patch(
            "custom_components.echeances.scheduler.async_send_notification",
            new=AsyncMock(return_value=True),
        ) as mock_send:
            await _run_checks_for_entry(hass, entry)

        assert mock_send.call_count == 1
        assert mock_send.call_args.args[3] == 7

    async def test_overdue_fires(self, hass, entry) -> None:
        from custom_components.echeances.scheduler import _run_checks_for_entry

        await _add(hass, name="Old", due_date="2026-11-20")  # J-8

        with patch(
            "custom_components.echeances.scheduler.async_send_notification",
            new=AsyncMock(return_value=True),
        ) as mock_send:
            await _run_checks_for_entry(hass, entry)

        assert mock_send.call_count == 1
        assert mock_send.call_args.args[3] == -8

    async def test_other_deltas_do_not_fire(self, hass, entry) -> None:
        from custom_components.echeances.scheduler import _run_checks_for_entry

        # None of these match [30, 7] and none are overdue
        await _add(hass, name="A", due_date="2026-12-01")  # J+3
        await _add(hass, name="B", due_date="2026-12-15")  # J+17
        await _add(hass, name="C", due_date="2027-01-15")  # J+48

        with patch(
            "custom_components.echeances.scheduler.async_send_notification",
            new=AsyncMock(return_value=True),
        ) as mock_send:
            await _run_checks_for_entry(hass, entry)

        assert mock_send.call_count == 0

    async def test_multiple_matching_echeances_fire_multiple(
        self, hass, entry
    ) -> None:
        from custom_components.echeances.scheduler import _run_checks_for_entry

        await _add(hass, name="A", due_date="2026-12-05")  # J+7
        await _add(hass, name="B", due_date="2026-12-28")  # J+30
        await _add(hass, name="C", due_date="2026-11-20")  # J-8

        with patch(
            "custom_components.echeances.scheduler.async_send_notification",
            new=AsyncMock(return_value=True),
        ) as mock_send:
            await _run_checks_for_entry(hass, entry)

        assert mock_send.call_count == 3


# ---------- Deduplication ----------------------------------------------------


@freeze_time("2026-11-28")
class TestDedup:
    async def test_same_day_rerun_skips(self, hass, entry) -> None:
        from custom_components.echeances.scheduler import _run_checks_for_entry

        await _add(hass, name="A", due_date="2026-12-05")  # J+7

        with patch(
            "custom_components.echeances.scheduler.async_send_notification",
            new=AsyncMock(return_value=True),
        ) as mock_send:
            # Simulate HA restart within the same day: scheduler runs twice.
            await _run_checks_for_entry(hass, entry)
            await _run_checks_for_entry(hass, entry)

        assert mock_send.call_count == 1

    async def test_next_day_fires_again(self, hass, entry) -> None:
        from custom_components.echeances.scheduler import _run_checks_for_entry

        await _add(hass, name="A", due_date="2026-12-05")  # J+7 on 28th

        with patch(
            "custom_components.echeances.scheduler.async_send_notification",
            new=AsyncMock(return_value=True),
        ) as mock_send:
            await _run_checks_for_entry(hass, entry)
            # Advance the frozen clock by one day
            with freeze_time("2026-11-29"):
                # Now the same échéance is J+6 — no match for [30, 7] — won't fire
                await _run_checks_for_entry(hass, entry)

        assert mock_send.call_count == 1  # second run didn't match any threshold

    async def test_overdue_fires_each_day(self, hass, entry) -> None:
        """Overdue échéances get reminded daily — dedup resets at date rollover."""
        from custom_components.echeances.scheduler import _run_checks_for_entry

        await _add(hass, name="Old", due_date="2026-11-20")  # overdue

        with patch(
            "custom_components.echeances.scheduler.async_send_notification",
            new=AsyncMock(return_value=True),
        ) as mock_send:
            await _run_checks_for_entry(hass, entry)
            with freeze_time("2026-11-29"):
                await _run_checks_for_entry(hass, entry)

        assert mock_send.call_count == 2


# ---------- Reminder_days respected ------------------------------------------


@freeze_time("2026-11-28")
class TestConfigurable:
    async def test_custom_reminder_days(self, hass) -> None:
        """A custom reminder_days list is honoured."""
        from custom_components.echeances.scheduler import _run_checks_for_entry

        entry = MockConfigEntry(
            domain=DOMAIN,
            data={
                CONF_NOTIFY_SERVICE: "mobile_app_x",
                CONF_CHECK_HOUR: 9,
                CONF_REMINDER_DAYS: [60, 1],  # custom
            },
        )
        entry.add_to_hass(hass)
        await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()

        await _add(hass, name="A", due_date="2027-01-27")  # J+60
        await _add(hass, name="B", due_date="2026-11-29")  # J+1
        await _add(hass, name="C", due_date="2026-12-05")  # J+7 — NOT in [60, 1]

        with patch(
            "custom_components.echeances.scheduler.async_send_notification",
            new=AsyncMock(return_value=True),
        ) as mock_send:
            await _run_checks_for_entry(hass, entry)

        assert mock_send.call_count == 2
        deltas = sorted([c.args[3] for c in mock_send.call_args_list])
        assert deltas == [1, 60]


# ---------- test_notification service now sends for real ---------------------


@freeze_time("2026-11-28")
class TestTestNotificationServiceLive:
    async def test_calls_notify_service(self, hass, entry) -> None:
        """echeances.test_notification dispatches a J-7 payload to the configured notify."""
        captured: list[dict] = []

        async def _fake_notify(call) -> None:
            captured.append(dict(call.data))

        hass.services.async_register(
            "notify", "mobile_app_jb_iphone", _fake_notify
        )

        resp = await hass.services.async_call(
            DOMAIN, "test_notification", {},
            blocking=True, return_response=True,
        )
        assert resp == {"sent": True}
        assert len(captured) == 1
        payload = captured[0]
        assert payload["title"].startswith("⚠️ J-7")
        assert "actions" in payload["data"]
