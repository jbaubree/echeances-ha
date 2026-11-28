"""Tests for the sidebar panel registration."""

from __future__ import annotations

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.echeances.const import (
    CONF_CHECK_HOUR,
    CONF_NOTIFY_SERVICE,
    CONF_REMINDER_DAYS,
    DOMAIN,
)
from custom_components.echeances.panel import (
    PANEL_ICON,
    PANEL_JS_URL,
    PANEL_TITLE,
    PANEL_URL_PATH,
)


@pytest.fixture
async def entry(hass):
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


class TestPanelRegistration:
    async def test_panel_in_sidebar(self, hass, entry) -> None:
        """After setup, `echeances` appears in HA's frontend panel registry."""
        panels = hass.data.get("frontend_panels", {})
        assert PANEL_URL_PATH in panels
        panel = panels[PANEL_URL_PATH]
        assert panel.sidebar_title == PANEL_TITLE
        assert panel.sidebar_icon == PANEL_ICON

    async def test_panel_custom_config(self, hass, entry) -> None:
        """The panel_custom config points at our Lit module."""
        panels = hass.data["frontend_panels"]
        panel = panels[PANEL_URL_PATH]
        config = panel.config
        assert config["_panel_custom"]["name"] == "echeances-panel"
        assert config["_panel_custom"]["module_url"] == PANEL_JS_URL
        assert config["_panel_custom"]["embed_iframe"] is False

    async def test_panel_removed_on_unload(self, hass, entry) -> None:
        """After unloading the config entry, the sidebar entry is gone."""
        assert PANEL_URL_PATH in hass.data["frontend_panels"]
        await hass.config_entries.async_unload(entry.entry_id)
        await hass.async_block_till_done()
        assert PANEL_URL_PATH not in hass.data["frontend_panels"]
