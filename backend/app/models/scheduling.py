"""One non-preemptive inference slot: interactive FIFO ahead of deferrable work."""
import asyncio
import heapq
import itertools


class PriorityInferenceLock:
    def __init__(self) -> None:
        self._locked = False
        self._sequence = itertools.count()
        self._waiters: list[tuple[int,int,asyncio.Future[bool]]] = []

    def locked(self) -> bool:
        return self._locked

    @property
    def interactive_waiting(self) -> bool:
        return any(priority==0 and not future.done() for priority,_,future in self._waiters)

    async def acquire(self, *, interactive: bool = False) -> bool:
        if not self._locked:
            self._locked = True
            return True
        future = asyncio.get_running_loop().create_future()
        heapq.heappush(self._waiters,(0 if interactive else 1,next(self._sequence),future))
        try:
            await future
            return True
        except asyncio.CancelledError:
            if future.done() and not future.cancelled():
                self.release()  # The slot was granted just before cancellation.
            else:
                future.cancel()
            raise

    def release(self) -> None:
        if not self._locked:
            raise RuntimeError('Inference slot is not acquired')
        while self._waiters:
            _,_,future=heapq.heappop(self._waiters)
            if not future.done():
                future.set_result(True)
                return
        self._locked=False

    async def __aenter__(self) -> "PriorityInferenceLock":
        await self.acquire()
        return self

    async def __aexit__(self, *_: object) -> None:
        self.release()
