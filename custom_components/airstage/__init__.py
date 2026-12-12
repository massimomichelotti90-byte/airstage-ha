"""Fujitsu AIRSTAGE Cloud integration."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import CONF_PASSWORD, CONF_USERNAME, Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import AirstageApi
from .const import CONF_BASE_URL, CONF_COUNTRY, CONF_LANGUAGE, DOMAIN
from .coordinator import AirstageCoordinator

PLATFORMS = [Platform.CLIMATE, Platform.SENSOR]


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Serve the optional dashboard card once for all config entries."""
    card = Path(__file__).parent / "frontend" / "airstage-card.js"
    await hass.http.async_register_static_paths([
        StaticPathConfig("/airstage/airstage-card.js", str(card), False),
    ])
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    data = entry.data
    api = AirstageApi(
        async_get_clientsession(hass), data[CONF_BASE_URL], data[CONF_USERNAME],
        data[CONF_PASSWORD], data[CONF_COUNTRY], data[CONF_LANGUAGE],
    )
    coordinator = AirstageCoordinator(hass, api)
    await coordinator.async_config_entry_first_refresh()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = {"coordinator": coordinator}
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        hass.data[DOMAIN].pop(entry.entry_id)
    return unloaded
