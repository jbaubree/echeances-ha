"""Tests for sensor + binary_sensor platforms (Phase D, part 2/2)."""

from __future__ import annotations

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
    """Config entry + platforms forwarded."""
    entry = MockConfigEntry(
        domain=DOMAIN,
        data={
            CONF_NOTIFY_SERVICE: "mobile_app_x",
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
    """Convenience wrapper around the echeances.add service."""
    resp = await hass.services.async_call(
        DOMAIN, "add", kwargs, blocking=True, return_response=True
    )
    await hass.async_block_till_done()
    return resp


# ---------- Empty state (no échéances) ---------------------------------------


@freeze_time("2026-11-28")
class TestEmpty:
    async def test_four_entities_registered(self, hass, entry) -> None:
        """All four entities exist in the state machine right after setup."""
        for eid in (
            "sensor.echeances_next",
            "sensor.echeances_overdue_count",
            "sensor.echeances_upcoming_7d_count",
            "binary_sensor.echeances_has_overdue",
        ):
            assert hass.states.get(eid) is not None, f"{eid} missing"

    async def test_next_is_unknown(self, hass, entry) -> None:
        assert hass.states.get("sensor.echeances_next").state == "unknown"

    async def test_counters_are_zero(self, hass, entry) -> None:
        assert hass.states.get("sensor.echeances_overdue_count").state == "0"
        assert hass.states.get("sensor.echeances_upcoming_7d_count").state == "0"
        assert hass.states.get("sensor.echeances_overdue_count").attributes[
            "ids"
        ] == []

    async def test_binary_sensor_off(self, hass, entry) -> None:
        assert hass.states.get("binary_sensor.echeances_has_overdue").state == "off"


# ---------- Service-driven state updates --------------------------------------


@freeze_time("2026-11-28")
class TestStateUpdates:
    async def test_add_updates_next_state(self, hass, entry) -> None:
        await _add(hass, name="A", due_date="2026-12-03")  # J+5
        state = hass.states.get("sensor.echeances_next")
        assert state.state == "5"
        assert state.attributes["name"] == "A"

    async def test_overdue_echeance_becomes_next_with_negative(
        self, hass, entry
    ) -> None:
        await _add(hass, name="Future", due_date="2026-12-15")  # J+17
        await _add(hass, name="Overdue", due_date="2026-11-20")  # J-8
        state = hass.states.get("sensor.echeances_next")
        assert state.state == "-8"
        assert state.attributes["name"] == "Overdue"

    async def test_overdue_count_increments(self, hass, entry) -> None:
        resp_a = await _add(hass, name="A", due_date="2026-11-20")
        resp_b = await _add(hass, name="B", due_date="2026-11-25")
        state = hass.states.get("sensor.echeances_overdue_count")
        assert state.state == "2"
        assert set(state.attributes["ids"]) == {resp_a["id"], resp_b["id"]}

    async def test_binary_sensor_turns_on_with_overdue(self, hass, entry) -> None:
        await _add(hass, name="Old", due_date="2026-11-20")
        assert hass.states.get("binary_sensor.echeances_has_overdue").state == "on"

    async def test_upcoming_7d_window(self, hass, entry) -> None:
        """Only J+0 through J+7 inclusive count."""
        await _add(hass, name="Today", due_date="2026-11-28")  # J+0
        await _add(hass, name="J7", due_date="2026-12-05")  # J+7 (included)
        await _add(hass, name="J8", due_date="2026-12-06")  # J+8 (excluded)
        await _add(hass, name="Overdue", due_date="2026-11-20")  # excluded
        state = hass.states.get("sensor.echeances_upcoming_7d_count")
        assert state.state == "2"

    async def test_delete_updates_counters(self, hass, entry) -> None:
        resp = await _add(hass, name="X", due_date="2026-11-20")
        assert hass.states.get("sensor.echeances_overdue_count").state == "1"

        await hass.services.async_call(
            DOMAIN, "delete", {"id": resp["id"]},
            blocking=True, return_response=True,
        )
        await hass.async_block_till_done()
        assert hass.states.get("sensor.echeances_overdue_count").state == "0"
        assert hass.states.get("sensor.echeances_next").state == "unknown"
        assert hass.states.get("binary_sensor.echeances_has_overdue").state == "off"

    async def test_renew_shifts_next_state(self, hass, entry) -> None:
        resp = await _add(
            hass,
            name="CT",
            due_date="2026-12-05",  # J+7
            recurrence_value=1,
            recurrence_unit="years",
        )
        assert hass.states.get("sensor.echeances_next").state == "7"

        await hass.services.async_call(
            DOMAIN, "renew", {"id": resp["id"]},
            blocking=True, return_response=True,
        )
        await hass.async_block_till_done()
        # After renew: +1 year → 2027-12-05, which is J+372 from 2026-11-28
        state = hass.states.get("sensor.echeances_next")
        assert int(state.state) > 300  # roughly 1 year later


# ---------- Attribute payload shape ------------------------------------------


@freeze_time("2026-11-28")
class TestAttributes:
    async def test_next_attributes_full_payload(self, hass, entry) -> None:
        resp = await _add(
            hass,
            name="Assurance voiture",
            due_date="2026-12-03",
            category="Assurance",
            amount=420.5,
            note="yearly",
            recurrence_value=1,
            recurrence_unit="years",
        )
        attrs = hass.states.get("sensor.echeances_next").attributes
        assert attrs["name"] == "Assurance voiture"
        assert attrs["due_date"] == "2026-12-03"
        assert attrs["amount"] == 420.5
        assert attrs["category"] == "Assurance"
        assert attrs["id"] == resp["id"]
        assert attrs["recurrence"] == {"value": 1, "unit": "years"}

    async def test_next_attributes_null_recurrence(self, hass, entry) -> None:
        await _add(hass, name="One-shot", due_date="2026-12-03")
        attrs = hass.states.get("sensor.echeances_next").attributes
        assert attrs["recurrence"] is None

    async def test_next_unit_of_measurement_days(self, hass, entry) -> None:
        await _add(hass, name="X", due_date="2026-12-03")
        state = hass.states.get("sensor.echeances_next")
        assert state.attributes["unit_of_measurement"] == "days"
