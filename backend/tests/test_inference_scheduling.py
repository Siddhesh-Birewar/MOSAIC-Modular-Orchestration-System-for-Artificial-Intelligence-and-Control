"""Deterministic priority and cancellation fixtures; never run a model."""
import asyncio
from app.models.scheduling import PriorityInferenceLock


def test_interactive_waiter_goes_before_queued_background_without_preemption():
    async def run():
        lock=PriorityInferenceLock();order=[]
        await lock.acquire()
        async def job(name,interactive=False):
            await lock.acquire(interactive=interactive)
            try:order.append(name)
            finally:lock.release()
        background=asyncio.create_task(job('background'));await asyncio.sleep(0)
        interactive=asyncio.create_task(job('interactive',True));await asyncio.sleep(0)
        assert lock.interactive_waiting and order==[]
        lock.release();await asyncio.gather(background,interactive)
        assert order==['interactive','background'] and not lock.locked()
    asyncio.run(run())


def test_cancelled_or_just_granted_waiter_cannot_leak_slot():
    async def run():
        lock=PriorityInferenceLock();await lock.acquire()
        waiting=asyncio.create_task(lock.acquire(interactive=True));await asyncio.sleep(0)
        waiting.cancel()
        try:await waiting
        except asyncio.CancelledError:pass
        assert not lock.interactive_waiting
        granted=asyncio.create_task(lock.acquire(interactive=True));await asyncio.sleep(0)
        lock.release();granted.cancel()
        try:await granted
        except asyncio.CancelledError:pass
        assert not lock.locked()
        async with lock:assert lock.locked()
    asyncio.run(run())
