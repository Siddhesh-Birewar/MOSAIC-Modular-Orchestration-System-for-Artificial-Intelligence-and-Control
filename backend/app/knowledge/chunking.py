"""Original-text chunking at paragraphs/sentences, with page and heading provenance."""

import re
from app.knowledge.types import Chunk, KnowledgeError, Limits, Page, estimated_tokens


def _pieces(text: str, budget: int) -> list[str]:
    if estimated_tokens(text) <= budget:
        return [text]
    result: list[str] = []
    current = ''
    for word in re.findall(r'\S+\s*', text):
        # Even a pathological unbroken word is bounded; Unicode code points stay intact.
        for part in [word] if estimated_tokens(word) <= budget else list(word):
            if current and estimated_tokens(current + part) > budget:
                result.append(current.strip()); current = ''
            current += part
    if current.strip(): result.append(current.strip())
    return result


def chunk_pages(pages: list[Page], limits: Limits) -> list[Chunk]:
    chunks: list[Chunk] = []
    section: str | None = None
    for page in pages:
        current: list[str] = []
        def flush(overlap: bool = True) -> None:
            nonlocal current
            text = '\n\n'.join(current).strip()
            if text:
                chunks.append(Chunk(text, page.number, section, len(chunks), estimated_tokens(text), page.method))
                if len(chunks) > limits.max_chunks: raise KnowledgeError('chunk_limit')
            tail: list[str] = []
            if overlap:
                sentences=re.split(r'(?<=[.!?।])\s+|\n\n','\n\n'.join(current))
                for unit in reversed(sentences):
                    if estimated_tokens('\n\n'.join([unit,*tail])) > limits.overlap_tokens: break
                    tail.insert(0,unit)
            current = tail
        # Newlines separate Markdown headings, blank lines preserve paragraph boundaries.
        paragraphs = re.split(r'\n\s*\n|(?m:^)(?=#{1,6}\s)',page.text)
        for paragraph in paragraphs:
            paragraph = paragraph.strip()
            if not paragraph: continue
            heading = re.match(r'^(#{1,6})\s+([^\n]+)(?:\n|$)',paragraph)
            if heading:
                flush(False)
                section = heading[2][:200]
            units = [paragraph] if estimated_tokens(paragraph) <= limits.chunk_tokens else re.split(r'(?<=[.!?।])\s+',paragraph)
            for sentence in units:
                for unit in _pieces(sentence,limits.chunk_tokens):
                    if current and estimated_tokens('\n\n'.join([*current,unit])) > limits.chunk_tokens:
                        flush()
                        if current and estimated_tokens('\n\n'.join([*current,unit])) > limits.chunk_tokens:
                            current = []
                    current.append(unit)
        flush(False)
    return chunks
