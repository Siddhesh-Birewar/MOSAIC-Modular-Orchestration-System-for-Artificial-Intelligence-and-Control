"""Small deterministic desktop intents. Parsing never executes an operation."""

from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Any

from app.tools.builtin.applications import APPLICATION_CANDIDATES


@dataclass(frozen=True)
class DesktopIntent:
    tool_id: str | None
    arguments: dict[str, Any]
    label: str


def route_intent(message: str) -> DesktopIntent | None:
    """Return only exact reviewed commands; action-like unknowns get a safe refusal."""
    text = message.strip().rstrip('.?!').strip()
    if not text or len(text) > 400:
        return None
    lowered = text.casefold()
    power={'keep display awake':'display_awake_start','stop keeping display awake':'display_awake_stop','keep awake status':'display_awake_status'}
    if lowered in power:return DesktopIntent(power[lowered],{},lowered)
    system = {
        'battery': 'system_battery', 'battery status': 'system_battery',
        'what is my battery level': 'system_battery', 'how much battery do i have': 'system_battery',
        'am i charging': 'system_battery', 'system information': 'system_macos_version',
        'macos version': 'system_macos_version', 'cpu usage': 'system_cpu_usage',
        'memory usage': 'system_memory', 'available memory': 'system_memory',
        'disk space': 'system_disk', 'system uptime': 'system_uptime',
    }
    if lowered in system:
        return DesktopIntent(system[lowered], {}, text)

    named = (re.fullmatch(r'open apple music and play (.+)', text, re.I)
             or re.fullmatch(r'play (.+) (?:in|on) apple music', text, re.I))
    if named:
        title = named.group(1).strip()
        if 2 <= len(title) <= 160:
            return DesktopIntent('music_control', {'action': 'play_named', 'title': title}, f'Play {title} from the local Music library')
        return DesktopIntent(None, {}, 'The song title must be between 2 and 160 characters.')
    search = re.fullmatch(r'(?:search|find)(?: for)? (.+) (?:in|on) apple music', text, re.I)
    if search:
        title = search.group(1).strip()
        if 2 <= len(title) <= 160:
            return DesktopIntent('music_control', {'action': 'search', 'title': title}, f'Search the local Music library for {title}')
        return DesktopIntent(None, {}, 'The song title must be between 2 and 160 characters.')
    music = {
        'open apple music': 'open', 'play music': 'play', 'play apple music': 'play',
        'pause music': 'pause', 'pause apple music': 'pause',
        'resume music': 'resume', 'resume apple music': 'resume',
        'next song': 'next', 'next track': 'next', 'previous song': 'previous',
        'previous track': 'previous', 'music status': 'status',
        "what's playing": 'status', 'what is playing': 'status',
    }
    if lowered in music:
        action = music[lowered]
        return DesktopIntent('music_control', {'action': action}, f'Apple Music: {action}')

    app = re.fullmatch(r'open (.+)', text, re.I)
    if app:
        name = next((name for name in APPLICATION_CANDIDATES if name.casefold() == app.group(1).casefold()), None)
        if name:
            return DesktopIntent('applications_launch', {'application': name}, f'Open {name}')
        return DesktopIntent(None, {}, 'I can open only explicitly allowlisted applications.')
    if re.match(r'^(?:play|pause|resume|skip|next|previous|launch|run|delete|change settings)\b', lowered):
        return DesktopIntent(None, {}, 'I cannot verify a supported action for that request. Please give a specific supported command.')
    return None
