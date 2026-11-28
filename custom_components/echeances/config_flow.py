"""Config and options flow for the Échéances integration."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.selector import (
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
)

from .const import (
    CONF_CHECK_HOUR,
    CONF_NOTIFY_SERVICE,
    CONF_REMINDER_DAYS,
    DEFAULT_CHECK_HOUR,
    DEFAULT_REMINDER_DAYS,
    DOMAIN,
)


def _notify_service_options(hass: HomeAssistant) -> list[str]:
    """List registered notify.* services (excluding the generic 'notify' alias)."""
    services = hass.services.async_services().get("notify", {})
    return sorted(name for name in services if name != "notify")


def _parse_reminder_days(raw: Any) -> list[int]:
    """Parse '30, 7' / '30 7' / '30,7' / [30, 7] into a list[int].

    Raises ValueError on empty input, non-integer tokens, or negative values.
    """
    if isinstance(raw, list):
        parsed: list[int] = []
        for v in raw:
            if not isinstance(v, int) or isinstance(v, bool):
                raise ValueError(f"not an int: {v!r}")
            parsed.append(v)
    else:
        text = str(raw).replace(",", " ")
        tokens = [t for t in text.split() if t]
        if not tokens:
            raise ValueError("empty")
        parsed = [int(t) for t in tokens]  # ValueError on non-numeric

    if not parsed:
        raise ValueError("empty")
    for v in parsed:
        if v < 0:
            raise ValueError(f"negative: {v}")
    return parsed


def _build_schema(
    hass: HomeAssistant, defaults: dict[str, Any] | None = None
) -> vol.Schema:
    """Build the form schema with current values pre-filled as defaults."""
    defaults = defaults or {}
    reminder_days = defaults.get(CONF_REMINDER_DAYS, DEFAULT_REMINDER_DAYS)
    reminder_default = (
        ", ".join(str(d) for d in reminder_days)
        if isinstance(reminder_days, list)
        else str(reminder_days)
    )

    return vol.Schema(
        {
            vol.Required(
                CONF_NOTIFY_SERVICE,
                default=defaults.get(CONF_NOTIFY_SERVICE, vol.UNDEFINED),
            ): SelectSelector(
                SelectSelectorConfig(
                    options=_notify_service_options(hass),
                    mode=SelectSelectorMode.DROPDOWN,
                    custom_value=True,
                )
            ),
            vol.Required(
                CONF_CHECK_HOUR,
                default=defaults.get(CONF_CHECK_HOUR, DEFAULT_CHECK_HOUR),
            ): NumberSelector(
                # Range validation lives in _validate so the error is user-facing
                # on the form; the selector only controls the UI widget.
                NumberSelectorConfig(step=1, mode=NumberSelectorMode.BOX)
            ),
            vol.Required(
                CONF_REMINDER_DAYS, default=reminder_default
            ): TextSelector(),
        }
    )


def _validate(user_input: dict[str, Any]) -> tuple[dict[str, Any], dict[str, str]]:
    """Validate submitted form data. Returns (clean_data, errors)."""
    errors: dict[str, str] = {}
    clean: dict[str, Any] = {}

    notify_service = user_input.get(CONF_NOTIFY_SERVICE)
    if not notify_service or not isinstance(notify_service, str):
        errors[CONF_NOTIFY_SERVICE] = "invalid_notify_service"
    else:
        clean[CONF_NOTIFY_SERVICE] = notify_service.strip()

    try:
        hour = int(user_input[CONF_CHECK_HOUR])
    except (TypeError, ValueError, KeyError):
        errors[CONF_CHECK_HOUR] = "invalid_hour"
    else:
        if hour < 0 or hour > 23:
            errors[CONF_CHECK_HOUR] = "invalid_hour"
        else:
            clean[CONF_CHECK_HOUR] = hour

    try:
        clean[CONF_REMINDER_DAYS] = _parse_reminder_days(
            user_input.get(CONF_REMINDER_DAYS, "")
        )
    except (ValueError, TypeError):
        errors[CONF_REMINDER_DAYS] = "empty_reminder_days"

    return clean, errors


class EcheancesConfigFlow(ConfigFlow, domain=DOMAIN):
    """Initial setup flow."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")

        errors: dict[str, str] = {}
        if user_input is not None:
            clean, errors = _validate(user_input)
            if not errors:
                return self.async_create_entry(title="Échéances", data=clean)

        return self.async_show_form(
            step_id="user",
            data_schema=_build_schema(self.hass, user_input),
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return EcheancesOptionsFlow()


class EcheancesOptionsFlow(OptionsFlow):
    """Post-setup edit flow.

    HA 2024.11+ provides `self.config_entry` as an auto-injected property on
    OptionsFlow — do not assign it in __init__ or override it.
    """

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}

        if user_input is not None:
            clean, errors = _validate(user_input)
            if not errors:
                # Write to entry.options; the update listener in __init__
                # picks this up and reloads the integration.
                return self.async_create_entry(title="", data=clean)

        # Pre-fill with effective config (data < options).
        effective = {**self.config_entry.data, **self.config_entry.options}
        return self.async_show_form(
            step_id="init",
            data_schema=_build_schema(self.hass, user_input or effective),
            errors=errors,
        )
