"""Pure schedule math. UTC instants in storage, civil time for daily and weekly rules."""

from datetime import datetime, timedelta, timezone

from app.automation.contracts import Condition, Definition, Interval, Manual, Once, Weekly, zone

UTC = timezone.utc


def next_due(definition: Definition, after: float, *, inclusive: bool = False) -> float | None:
    trigger = definition.trigger
    if isinstance(trigger, Manual):
        return None
    if isinstance(trigger, Once):
        occurrence = trigger.at.timestamp()
        return occurrence if occurrence > after or inclusive and occurrence == after else None
    if isinstance(trigger, Interval):
        return after + trigger.seconds
    if isinstance(trigger, Condition):
        return after + trigger.poll_seconds
    tz = zone(definition.timezone or 'Asia/Kolkata')
    start = datetime.fromtimestamp(after, UTC).astimezone(tz).date()
    for offset in range(15):
        day = start + timedelta(days=offset)
        if isinstance(trigger, Weekly) and day.weekday() not in trigger.weekdays:
            continue
        wall = datetime.combine(day, trigger.at)
        first = wall.replace(tzinfo=tz, fold=0)
        instant = first.timestamp()
        # Skip nonexistent wall times and select the first occurrence on a fold.
        if datetime.fromtimestamp(instant, tz).replace(tzinfo=None) != wall:
            continue
        if instant > after or inclusive and instant == after:
            return instant
    return None


def advance(definition: Definition, due: float, now: float) -> float | None:
    trigger = definition.trigger
    if isinstance(trigger, Interval):
        return due + (int(max(0, now-due) // trigger.seconds)+1)*trigger.seconds
    return next_due(definition, max(now, due))


def display(instant: float | None, timezone_name: str = 'UTC') -> str | None:
    if instant is None:
        return None
    return datetime.fromtimestamp(instant, zone(timezone_name)).isoformat()
