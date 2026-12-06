'use client';

import type { LiveVoiceController } from './use-voice-live';
import { useChat } from '@/components/chat/state';
import { ResourceAssessmentNotice } from '@/components/chat/resource-deferred-notice';

const labels = {
  idle:'Ready', permission:'Requesting microphone permission', listening:'Listening',
  transcribing:'Transcribing', thinking:'Thinking', synthesizing:'Synthesizing speech',
  playback_ready:'Audio ready', speaking:'Speaking', deferred:'Resource deferred',
  disconnected:'Disconnected', cancelled:'Stopped', error:'Voice stopped',
} as const;

export function LiveVoicePanel({ voice }: { voice: LiveVoiceController }) {
  const chat = useChat();
  const terminal = ['idle','deferred','disconnected','cancelled','error'].includes(voice.state.phase);
  return <section aria-label="I03 live voice acceptance" style={{marginTop:24,padding:'24px 28px',borderRadius:28,border:'1px solid rgba(255,255,255,.12)',background:'linear-gradient(140deg,rgba(255,255,255,.07),rgba(255,255,255,.015))',boxShadow:'0 22px 60px rgba(0,0,0,.22)',backdropFilter:'blur(18px)'}}>
    <div className="eyebrow"><span className="eyebrow-line"/> I03 / OWNER CONTROLLED · ENGLISH</div>
    <h2 style={{fontSize:'clamp(22px,3vw,34px)',fontWeight:400,margin:'12px 0 6px'}}>Push to talk</h2>
    <p className="feature-muted">Real local speech-to-text, selected local chat model, macOS speech, and local playback. The microphone starts only when you press Start. Release to submit once.</p>
    <p role="status" aria-live="polite">Voice service: {voice.readiness === 'ready' ? 'ready' : voice.readiness === 'unknown' ? 'not assessed' : 'unavailable'} · {labels[voice.state.phase]}</p>
    {chat.model && <ResourceAssessmentNotice model={chat.model} />}
    <div className="feature-actions" style={{marginTop:18}}>
      <button className="feature-button" type="button" disabled={voice.busy} onClick={() => void voice.assess()}>Check voice readiness</button>
      {terminal && <button className="feature-button" type="button" disabled={!chat.unlocked || !chat.model || chat.busy || voice.readiness !== 'ready'} onClick={voice.start}>Start talking</button>}
      {voice.state.phase === 'listening' && <button className="feature-button" type="button" onClick={voice.release}>Release and send</button>}
      {voice.busy && <button className="feature-button" type="button" onClick={voice.cancel}>Stop and cancel</button>}
    </div>
    {!chat.unlocked && <p className="feature-muted">Unlock private chat in the Chat workspace first.</p>}
    {!chat.model && <p className="feature-muted">Select Qwen3 1.7B in private chat first.</p>}
    {voice.transcript && <div style={{marginTop:14}}><small className="eyebrow">TRANSCRIPTION PREVIEW</small><p>{voice.transcript}</p></div>}
    {voice.answer && <div style={{marginTop:14}}><small className="eyebrow">RESPONSE</small><p>{voice.answer}</p></div>}
    {voice.state.reason && <p role="alert" style={{marginTop:16,color:'#e9c4d5'}}>{voice.state.reason === 'resource_deferred' ? 'Memory admission deferred the request. No automatic retry. Your transcript remains visible.' : voice.state.reason === 'permission_denied' ? 'Microphone permission was denied. You can retry after allowing this application.' : `Voice stopped: ${voice.state.reason.replaceAll('_',' ')}.`}</p>}
  </section>;
}
