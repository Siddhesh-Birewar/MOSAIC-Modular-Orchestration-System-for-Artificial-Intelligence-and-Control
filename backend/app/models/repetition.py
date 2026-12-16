"""Detect sustained sentence loops in bounded plain conversational output."""
import re


def repeats_sentence(text: str) -> bool:
    tail = text[-2048:]
    if any(mark in tail for mark in (chr(96), '"', '“', '”', '\n>')):
        return False
    complete = re.split(r'(?<=[.!?।])\s*', tail)
    if len(complete) < 5:
        return False
    recent = [' '.join(sentence.casefold().split()) for sentence in complete[-5:-1]]
    return len(recent[0]) >= 24 and len(set(recent)) == 1
