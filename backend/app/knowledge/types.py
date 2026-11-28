"""Bounded, UI-independent knowledge contracts. Token counts are estimates."""

from dataclasses import dataclass
import math


class KnowledgeError(Exception):
    def __init__(self, code: str, status: int = 422) -> None:
        self.code, self.status = code, status
        super().__init__(code)


@dataclass(frozen=True)
class Limits:
    max_bytes: int = 10_000_000
    max_pages: int = 100
    max_chars: int = 1_000_000
    max_chunks: int = 2000
    max_documents: int = 1000
    max_vectors: int = 50_000
    chunk_tokens: int = 500
    overlap_tokens: int = 75
    batch_size: int = 8
    context_tokens: int = 2400
    extract_timeout: float = 20.0
    job_timeout: float = 240.0
    max_ocr_pages: int = 5

    def __post_init__(self) -> None:
        if not 100 <= self.chunk_tokens <= 800 or not 0 <= self.overlap_tokens < self.chunk_tokens // 2:
            raise ValueError('Invalid knowledge chunk limits')
        if not 1 <= self.batch_size <= 16 or not 256 <= self.context_tokens <= 6000:
            raise ValueError('Invalid knowledge batch/context limits')


@dataclass(frozen=True)
class Page:
    number: int | None
    text: str
    method: str = 'text'


@dataclass(frozen=True)
class Chunk:
    text: str
    page: int | None
    section: str | None
    order: int
    estimated_tokens: int
    method: str


def estimated_tokens(text: str) -> int:
    # Conservative byte heuristic for Unicode; deliberately not a tokenizer claim.
    return math.ceil(len(text.encode('utf-8')) / 3)
