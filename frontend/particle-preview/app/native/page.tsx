import { connection } from 'next/server'
import Page from '../page'

/** The native shell uses the same dashboard with request-time CSP nonces. */
export default async function NativePage() {
  await connection()
  const real = process.env.MOSAIC_NATIVE_MODE === 'real'
  const liveVoice = real && process.env.MOSAIC_NATIVE_VOICE_ACCEPTANCE === '1'
  const desktop=real && !!process.env.MOSAIC_NATIVE_DESKTOP_SESSION
  return <>
    <Page liveVoice={liveVoice} developer={!desktop} />
    {!desktop && <p role="status" style={{position:'fixed',left:16,top:68,zIndex:1000,
      color:'#b9a9b2',fontSize:11,letterSpacing:'0.12em',pointerEvents:'none'}}>
      {real ? liveVoice ? 'REAL VOICE ACCEPTANCE · DISPOSABLE DATA' : 'REAL AI ACCEPTANCE · DISPOSABLE DATA' : 'DISPOSABLE FIXTURE · SYNTHETIC BACKEND'}
    </p>}
  </>
}
