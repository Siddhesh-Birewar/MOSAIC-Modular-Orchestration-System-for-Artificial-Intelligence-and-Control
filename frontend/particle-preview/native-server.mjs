/** Existing Next app on a supervisor-owned, inherited loopback listener. */
import { createServer } from 'node:http'
import next from 'next'

const fd = Number(process.env.MOSAIC_NATIVE_LISTEN_FD)
if (!Number.isSafeInteger(fd) || fd < 3) {
  process.stderr.write('native_frontend_listener_invalid\n')
  process.exit(1)
}

try {
  const app = next({ dev: false, dir: process.cwd() })
  await app.prepare()
  const handler = app.getRequestHandler()
  const server = createServer((request, response) => handler(request, response))
  server.on('error', () => {
    process.stderr.write('native_frontend_listener_failed\n')
    process.exitCode = 1
  })
  server.listen({ fd })
} catch {
  process.stderr.write('native_frontend_start_failed\n')
  process.exitCode = 1
}
