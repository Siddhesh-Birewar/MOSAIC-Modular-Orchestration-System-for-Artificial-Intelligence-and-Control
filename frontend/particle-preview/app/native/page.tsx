import { connection } from 'next/server'
import Page from '../page'

/** The native shell uses the same dashboard with request-time CSP nonces. */
export default async function NativePage() {
  await connection()
  return <Page />
}
