"""Reviewed whole-utterance aliases for the desktop router."""
import re

ALIASES = {
    'check battery': 'battery',
    'मेरी बैटरी कितनी है': 'battery',
    'मेरी बेट्री कितनी है': 'battery',
    'मेरी बैट्री कितनी है': 'battery',
    'बैटरी कितनी है': 'battery',
    'meri battery kitni hai': 'battery',
    'battery percentage batao': 'battery',
    'बैटरी परसेंटेज बताओ': 'battery',
    'battery percent batao': 'battery',
    'battery kitni hai': 'battery',
    'मेरी battery कितनी है': 'battery',
    'रैम कितनी खाली है': 'available memory',
    'kitni memory free hai': 'available memory',
    'cpu usage batao': 'cpu usage',
    'storage kitni free hai': 'available storage',
    'check memory': 'available memory',
    'check cpu usage': 'cpu usage',
    'check ram': 'available memory',
    'कितनी ram उपलब्ध है': 'available memory',
    'कितनी रैम उपलब्ध है': 'available memory',
    'kitni ram free hai': 'available memory',
    'ram kitni free hai': 'available memory',
    'कैलकुलेटर खोलो': 'open Calculator',
}


def canonical_alias(text: str) -> str:
    lowered = text.casefold()
    if lowered in ALIASES:
        return ALIASES[lowered]
    caffeinate = re.fullmatch(r'caffeinate u r self( for [0-9]{1,4} (?:minutes?|hours?))?', lowered)
    if caffeinate:
        return 'caffeinate yourself' + (caffeinate[1] or '')
    if re.fullmatch(r'(?:(?:what is|what\x27s|check|show|tell me) )?(?:the |my )?(?:current )?(?:ram|memory) (?:status|usage)', lowered):
        return 'available memory'
    app = re.fullmatch(r"([a-z][a-z .]{0,40}) (?:kholo|खोलो)", lowered)
    if app:
        return 'open ' + app[1]
    duration = re.fullmatch(r'(?:screen ko (\d{1,4}) minutes? tak on rakh(?:o|na)|स्क्रीन को (\d{1,4}) मिनट तक चालू रखो)', lowered)
    if duration:
        return f'keep display awake for {int(duration[1] or duration[2])} minutes'
    return text


def clarify_voice_command(text: str) -> str | None:
    """Known recognition confusions require an exact fresh instruction."""
    match = re.fullmatch(r'(?:internet|finite|caffinate) yourself for (\d{1,4}) minutes?', text.casefold())
    if match and 1 <= int(match[1]) <= 1440:
        minutes = int(match[1])
        return f'Did you mean to keep the display awake for {minutes} minutes? Say “Keep display awake for {minutes} minutes” to request it.'
    return None
