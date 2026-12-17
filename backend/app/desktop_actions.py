"""Small deterministic desktop intents. Parsing never executes an operation."""

from __future__ import annotations

from dataclasses import dataclass
import re
import unicodedata
from app.personal.command_aliases import canonical_alias
from typing import Any

from app.tools.builtin.applications import APPLICATION_CANDIDATES


@dataclass(frozen=True)
class DesktopIntent:
    tool_id: str | None
    arguments: dict[str, Any]
    label: str


def normalize_command(message: str) -> str:
    value = " ".join(unicodedata.normalize("NFC", message).replace("’", "'").split()).rstrip(".?!।॥").strip()
    value = re.sub(r"^(?:hey\s+)?mosaic[, :]+", "", value, flags=re.I)
    value = re.sub(r"^(?:(?:could|would|can) you )?(?:please )?", "", value, flags=re.I)
    return re.sub(r",? please$", "", value, flags=re.I).strip()


def route_intent(message: str) -> DesktopIntent | None:
    """Return only exact reviewed commands; action-like unknowns get a safe refusal."""
    text = normalize_command(message)
    if not text or len(text) > 400:
        return None
    text = canonical_alias(text)
    lowered = text.casefold()
    if lowered == 'start ollama':
        return DesktopIntent('applications_launch', {'application':'Ollama'}, 'Open Ollama')
    volume = re.fullmatch(r'(?:set|change) (?:my |the )?(?:system |mac )?volume(?: to)? (\d{1,3})(?: ?%| percent)?', lowered)
    if volume:
        level = int(volume[1])
        if level > 100:
            return DesktopIntent(None, {}, 'Choose a system volume between 0 and 100 percent.')
        return DesktopIntent('system_volume_set', {'level':level}, f'Set system volume to {level}%')
    device_query = re.fullmatch(
        r"(?:what(?:'s| is) |show |tell me )?(?:my |the )?(?:current )?"
        r"(battery(?: level| status| percentage)?|cpu usage|(?:available|total) (?:ram|memory))"
        r"(?: (?:on|of) (?:my |this )?(?:macbook|mac|computer))?", lowered)
    if device_query:
        label = device_query[1]
        tool = 'system_battery' if label.startswith('battery') else 'system_cpu_usage' if label.startswith('cpu') else 'system_memory'
        return DesktopIntent(tool, {}, text)
    if re.fullmatch(r'how much (?:ram|memory)(?: is)? (?:available|free)(?: on (?:my |this )?(?:macbook|mac|computer))?', lowered):
        return DesktopIntent('system_memory', {}, text)
    if lowered == 'how long will my display stay awake':
        return DesktopIntent('display_awake_status', {}, text)
    if lowered == 'stop keeping my display awake':
        return DesktopIntent('display_awake_stop', {}, text)
    timed = re.fullmatch(r'(?:caffeinate(?: yourself)?|keep (?:the |my )?(?:display|screen) awake) for (\d{1,4}) (minutes?|hours?)',lowered)
    if timed:
        minutes=int(timed[1])*(60 if timed[2].startswith("hour") else 1)
        if 1<=minutes<=1440:
            return DesktopIntent('display_awake_start',{'minutes':minutes},f'Keep display awake for {minutes} minutes')
        return DesktopIntent(None,{},'Choose a duration from 1 minute to 24 hours.')
    power={'caffeinate':'display_awake_start','caffeinate yourself':'display_awake_start',
           'stop caffeination':'display_awake_stop','stop caffeinate':'display_awake_stop',
           'caffeination status':'display_awake_status','keep my screen awake':'display_awake_start','keep display awake':'display_awake_start','stop keeping display awake':'display_awake_stop','keep awake status':'display_awake_status'}
    if lowered in power:return DesktopIntent(power[lowered],{},lowered)
    system = {
        "what's my battery percentage":'system_battery',"what's my battery level":'system_battery',
        'what is my battery percentage':'system_battery','battery percentage':'system_battery',
        'how much ram is available':'system_memory','how much ram do i have available':'system_memory',
        'how much memory is available':'system_memory','available ram':'system_memory','free ram':'system_memory',
        'how much storage is free':'system_disk','how much disk space is free':'system_disk','free storage':'system_disk','available storage':'system_disk',
        'what time is it':'system_clock','what is the time':'system_clock',"what's the time":'system_clock',
        "what is today's date":'system_clock',"what's today's date":'system_clock',"today's date":'system_clock',
        'what day is it':'system_clock','date and time':'system_clock','current time':'system_clock',
        'battery': 'system_battery', 'battery status': 'system_battery',
        'what is my battery level': 'system_battery', 'how much battery do i have': 'system_battery',
        'am i charging': 'system_battery', 'system information': 'system_macos_version',
        'macos version': 'system_macos_version', 'cpu usage': 'system_cpu_usage',
        'memory usage': 'system_memory', 'available memory': 'system_memory',
        'disk space': 'system_disk', 'system uptime': 'system_uptime',
    }
    if lowered in system:
        return DesktopIntent(system[lowered], {}, text)

    volume = re.fullmatch(r'(?:set )?(?:apple )?music volume(?: to)? (\d{1,3})(?: ?%| percent)?', lowered)
    if volume:
        level = int(volume[1])
        if level > 100:
            return DesktopIntent(None, {}, 'Choose a Music volume between 0 and 100 percent.')
        return DesktopIntent('music_control', {'action':'volume','level':level}, f'Set Apple Music volume to {level}%')
    group = re.fullmatch(r'play (?:my |the )?(playlist|album|artist|songs by|music by) (.+?)(?: (?:in|on) apple music)?', text, re.I)
    if group:
        kind = group[1].lower()
        if kind.endswith(' by'):
            kind = 'artist'
        title = group[2].strip()
        if not 1 <= len(title) <= 160:
            return DesktopIntent(None, {}, 'Use a shorter name from your local Music library.')
        label = 'Play playlist' if kind == 'playlist' else f'Play a local track matching {kind}'
        return DesktopIntent('music_control', {'action':'play_'+kind,'title':title}, f'{label} {title}')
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
        'open music':'open','play some music':'play','play my music':'play','play the music':'play',
        'pause the music':'pause','resume the music':'resume','what song is playing':'status',
        'what track is playing':'status','skip this song':'next','play the next song':'next',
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

    app = re.fullmatch(r'(?:open|launch|bring up) (.+)', text, re.I)
    if app:
        target=app[1].casefold()
        target={'chrome':'google chrome','vs code':'visual studio code','vscode':'visual studio code',
                'v s code':'visual studio code','vs. code':'visual studio code','calc':'calculator',
                'apple notes':'notes'}.get(target,target)
        name = next((name for name in APPLICATION_CANDIDATES if name.casefold() == target), None)
        if name:
            return DesktopIntent('applications_launch', {'application': name}, f'Open {name}')
        return DesktopIntent(None, {}, 'I can open only explicitly allowlisted applications.')
    if re.match(r'^(?:play|pause|resume|skip|next|previous|launch|run|caffeinate|stop caffeination|delete|change settings)\b', lowered):
        return DesktopIntent(None, {}, 'I cannot verify a supported action for that request. Please give a specific supported command.')
    return None
