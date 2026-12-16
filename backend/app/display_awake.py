"""Owned fixed caffeinate invocation; never accepts a command, flags, or foreign PID."""
import asyncio
import os
import sys

class DisplayAwake:
    def __init__(self,enabled: bool):self.enabled=enabled;self.process=None;self.lock=asyncio.Lock()
    def status(self) -> dict:
        return {'active':self.process is not None and self.process.returncode is None,'scope':'display_idle_sleep',
                'supported':sys.platform=='darwin' and self.enabled,'physical_effect_verified':False}
    async def start(self) -> dict:
        async with self.lock:
            if not self.enabled or sys.platform!='darwin':raise PermissionError('Display control unavailable')
            if self.status()['active']:return {**self.status(),'duplicate':True}
            spawn=asyncio.create_task(asyncio.create_subprocess_exec('/usr/bin/caffeinate','-d','-w',str(os.getpid()),
                env={},stdin=asyncio.subprocess.DEVNULL,stdout=asyncio.subprocess.DEVNULL,stderr=asyncio.subprocess.DEVNULL,start_new_session=True))
            try:self.process=await asyncio.shield(spawn)
            except asyncio.CancelledError:
                self.process=await asyncio.shield(spawn)
                await asyncio.shield(self._stop_owned())
                raise
            if self.process.returncode is not None:raise RuntimeError('Keep-awake process exited')
            return {**self.status(),'duplicate':False}
    async def _stop_owned(self) -> dict:
        process=self.process
        if process is not None and process.returncode is None:
            try:process.terminate()
            except ProcessLookupError:pass
            try:await asyncio.wait_for(process.wait(),2)
            except TimeoutError:
                try:process.kill()
                except ProcessLookupError:pass
                await asyncio.wait_for(process.wait(),2)
        if process is not None and process.returncode is None:raise RuntimeError('Cleanup unconfirmed')
        self.process=None
        return self.status()
    async def stop(self) -> dict:
        async with self.lock:return await self._stop_owned()
