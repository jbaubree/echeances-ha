"""Tests for custom_components.echeances.config_flow."""

from __future__ import annotations

from unittest.mock import patch

import pytest
from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.echeances.const import (
    CONF_CHECK_HOUR,
    CONF_NOTIFY_SERVICE,
    CONF_REMINDER_DAYS,
    DOMAIN,
)


@pytest.fixture
def mock_notify_services(hass):
    """Register a couple of fake notify services so the flow can list them."""
    hass.services.async_register("notify", "mobile_app_jb_iphone", lambda _call: None)
    hass.services.async_register("notify", "mobile_app_pixel", lambda _call: None)


# ---------- User flow (initial setup) ----------------------------------------


class TestUserFlow:
    async def test_shows_form_on_init(self, hass, mock_notify_services) -> None:
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        assert result["type"] == FlowResultType.FORM
        assert result["step_id"] == "user"
        assert result.get("errors") in (None, {})

    async def test_creates_entry_on_valid_input(
        self, hass, mock_notify_services
    ) -> None:
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {
                CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
                CONF_CHECK_HOUR: 9,
                CONF_REMINDER_DAYS: "30, 7",
            },
        )
        assert result["type"] == FlowResultType.CREATE_ENTRY
        assert result["title"] == "Échéances"
        assert result["data"] == {
            CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
            CONF_CHECK_HOUR: 9,
            CONF_REMINDER_DAYS: [30, 7],
        }

    async def test_reminder_days_accepts_various_separators(
        self, hass, mock_notify_services
    ) -> None:
        """Comma, space, and comma+space separators are all accepted."""
        for raw, expected in [
            ("30, 7", [30, 7]),
            ("30,7", [30, 7]),
            ("30 7", [30, 7]),
            ("60, 30, 7", [60, 30, 7]),
            ("1", [1]),
        ]:
            # Each case uses a fresh single-instance flow — abort previous entry
            for e in hass.config_entries.async_entries(DOMAIN):
                await hass.config_entries.async_remove(e.entry_id)
            result = await hass.config_entries.flow.async_init(
                DOMAIN, context={"source": config_entries.SOURCE_USER}
            )
            result = await hass.config_entries.flow.async_configure(
                result["flow_id"],
                {
                    CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
                    CONF_CHECK_HOUR: 9,
                    CONF_REMINDER_DAYS: raw,
                },
            )
            assert (
                result["type"] == FlowResultType.CREATE_ENTRY
            ), f"failed for {raw!r}: {result}"
            assert result["data"][CONF_REMINDER_DAYS] == expected, f"failed for {raw!r}"

    async def test_single_instance_only(self, hass, mock_notify_services) -> None:
        """A second init with an existing entry must abort."""
        entry = MockConfigEntry(
            domain=DOMAIN,
            data={
                CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
                CONF_CHECK_HOUR: 9,
                CONF_REMINDER_DAYS: [30, 7],
            },
        )
        entry.add_to_hass(hass)

        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        assert result["type"] == FlowResultType.ABORT
        assert result["reason"] == "single_instance_allowed"

    async def test_invalid_hour_returns_error(
        self, hass, mock_notify_services
    ) -> None:
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {
                CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
                CONF_CHECK_HOUR: 24,
                CONF_REMINDER_DAYS: "30, 7",
            },
        )
        assert result["type"] == FlowResultType.FORM
        assert result["errors"] == {CONF_CHECK_HOUR: "invalid_hour"}

    async def test_empty_reminder_days_returns_error(
        self, hass, mock_notify_services
    ) -> None:
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {
                CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
                CONF_CHECK_HOUR: 9,
                CONF_REMINDER_DAYS: "",
            },
        )
        assert result["type"] == FlowResultType.FORM
        assert result["errors"] == {CONF_REMINDER_DAYS: "empty_reminder_days"}

    async def test_non_integer_reminder_days_returns_error(
        self, hass, mock_notify_services
    ) -> None:
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": config_entries.SOURCE_USER}
        )
        result = await hass.config_entries.flow.async_configure(
            result["flow_id"],
            {
                CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
                CONF_CHECK_HOUR: 9,
                CONF_REMINDER_DAYS: "abc",
            },
        )
        assert result["type"] == FlowResultType.FORM
        assert result["errors"] == {CONF_REMINDER_DAYS: "empty_reminder_days"}


# ---------- Options flow (post-setup edit) -----------------------------------


class TestOptionsFlow:
    @pytest.fixture
    async def entry(self, hass, mock_notify_services):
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

    async def test_shows_form(self, hass, entry) -> None:
        result = await hass.config_entries.options.async_init(entry.entry_id)
        assert result["type"] == FlowResultType.FORM
        assert result["step_id"] == "init"

    async def test_writes_options_and_reloads(self, hass, entry) -> None:
        """Submitting the options form writes to entry.options and reloads the integration."""
        with patch(
            "homeassistant.config_entries.ConfigEntries.async_reload",
            return_value=True,
        ) as reload_mock:
            result = await hass.config_entries.options.async_init(entry.entry_id)
            result = await hass.config_entries.options.async_configure(
                result["flow_id"],
                {
                    CONF_NOTIFY_SERVICE: "mobile_app_pixel",
                    CONF_CHECK_HOUR: 20,
                    CONF_REMINDER_DAYS: "60, 30, 7",
                },
            )
            await hass.async_block_till_done()

        assert result["type"] == FlowResultType.CREATE_ENTRY
        assert entry.options == {
            CONF_NOTIFY_SERVICE: "mobile_app_pixel",
            CONF_CHECK_HOUR: 20,
            CONF_REMINDER_DAYS: [60, 30, 7],
        }
        reload_mock.assert_called_with(entry.entry_id)

    async def test_invalid_hour_in_options(self, hass, entry) -> None:
        result = await hass.config_entries.options.async_init(entry.entry_id)
        result = await hass.config_entries.options.async_configure(
            result["flow_id"],
            {
                CONF_NOTIFY_SERVICE: "mobile_app_jb_iphone",
                CONF_CHECK_HOUR: 99,
                CONF_REMINDER_DAYS: "30, 7",
            },
        )
        assert result["type"] == FlowResultType.FORM
        assert result["errors"] == {CONF_CHECK_HOUR: "invalid_hour"}
