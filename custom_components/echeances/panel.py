"""Register the sidebar panel + static JS.

HA renders a left-nav tab titled "Échéances" that mounts `<echeances-panel>`
at `/echeances`. The web component (bundled Lit) is served from
`custom_components/echeances/www/echeances-panel.js`.
"""

from __future__ import annotations

import logging
from pathlib import Path

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant

_LOGGER = logging.getLogger(__name__)

PANEL_URL_PATH = "echeances"
PANEL_JS_URL = "/echeances-panel.js"
PANEL_TITLE = "Échéances"
PANEL_ICON = "mdi:calendar-clock"
_PANEL_CUSTOM_NAME = "echeances-panel"  # must match the Lit tag


async def async_register_panel(hass: HomeAssistant) -> None:
    """Idempotent: register the static JS route and the sidebar panel entry."""
    js_path = Path(__file__).parent / "www" / "echeances-panel.js"
    if not js_path.exists():
        _LOGGER.error(
            "Échéances panel bundle not found at %s — run scripts/build-panel.sh",
            js_path,
        )
        return

    # Register the static path (idempotent: HA raises if the same URL is
    # registered twice, but we guard via a flag in hass.data).
    static_flag = "echeances_static_registered"
    if not hass.data.get(static_flag):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(PANEL_JS_URL, str(js_path), False)]
        )
        hass.data[static_flag] = True

    # Remove any pre-existing panel registration (reloads, re-setup).
    try:
        frontend.async_remove_panel(hass, PANEL_URL_PATH)
    except Exception:  # noqa: BLE001 — frontend raises a bare exception on missing
        pass

    frontend.async_register_built_in_panel(
        hass,
        component_name="custom",
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        frontend_url_path=PANEL_URL_PATH,
        config={
            "_panel_custom": {
                "name": _PANEL_CUSTOM_NAME,
                "module_url": PANEL_JS_URL,
                "embed_iframe": False,
                "trust_external": False,
            }
        },
        require_admin=False,
    )
    _LOGGER.info("Registered Échéances sidebar panel at /%s", PANEL_URL_PATH)


def async_unregister_panel(hass: HomeAssistant) -> None:
    """Remove the sidebar panel entry. Static path stays — HA keeps it for the session."""
    try:
        frontend.async_remove_panel(hass, PANEL_URL_PATH)
    except Exception:  # noqa: BLE001
        pass
