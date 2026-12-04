"""Bounded IPC and minimal environment for fixed local child processes."""

import asyncio
import os


def child_environment() -> dict[str, str]:
    return {name: value for name, value in os.environ.items() if name in {'LANG', 'LC_ALL', 'TMPDIR'}}


async def bounded_stdout(process: asyncio.subprocess.Process, data: bytes | None, limit: int) -> bytes:
    async def send_input() -> None:
        if process.stdin is None:
            return
        try:
            if data:
                for position in range(0, len(data), 65536):
                    process.stdin.write(data[position:position+65536])
                    await process.stdin.drain()
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            process.stdin.close()

    writer = asyncio.create_task(send_input())
    output = bytearray()
    try:
        assert process.stdout is not None
        while block := await process.stdout.read(65536):
            if len(output) + len(block) > limit:
                raise ValueError('Child response exceeds limit')
            output.extend(block)
        await writer
        await process.wait()
        return bytes(output)
    finally:
        if not writer.done():
            writer.cancel()
        await asyncio.gather(writer, return_exceptions=True)
