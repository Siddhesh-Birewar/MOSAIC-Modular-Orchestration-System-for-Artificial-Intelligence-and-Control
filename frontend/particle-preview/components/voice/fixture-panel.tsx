'use client';

import type { VoiceFixtureController } from './use-voice-fixture';
import type { FixtureScenario } from '@/lib/voice/fixture';

const SCENARIOS: { value:FixtureScenario; label:string }[] = [
  { value:'success', label:'Successful fixture' },
  { value:'permission_denied', label:'Permission denied fixture' },
  { value:'resource_deferred', label:'Resource deferred fixture' },
  { value:'disconnected', label:'Disconnected fixture' },
  { value:'transcription_error', label:'Transcription error fixture' },
  { value:'playback_error', label:'Playback error fixture' },
];

const LABELS = {
  idle:'Ready', permission:'Checking simulated permission', listening:'Listening · synthetic capture',
  transcribing:'Transcribing synthetic input', thinking:'Preparing synthetic response',
  synthesizing:'Preparing synthetic speech', playback_ready:'Speech ready · silent fixture',
  speaking:'Speaking animation · simulated playback event', deferred:'Resource deferred',
  disconnected:'Disconnected', cancelled:'Stopped', error:'Fixture error',
} as const;

export function VoiceFixturePanel({ fixture }: { fixture: VoiceFixtureController }) {
  const { state } = fixture;
  const terminal = ['idle','deferred','disconnected','cancelled','error'].includes(state.phase);
  return <section aria-label="I03 voice fixture" style={{marginTop:24,padding:'24px 28px',borderRadius:28,border:'1px solid rgba(255,255,255,.12)',background:'linear-gradient(140deg,rgba(255,255,255,.07),rgba(255,255,255,.015))',boxShadow:'0 22px 60px rgba(0,0,0,.22)',backdropFilter:'blur(18px)'}}>
    <div className="eyebrow"><span className="eyebrow-line"/> I03 / FIXTURE ONLY</div>
    <h2 style={{fontSize:'clamp(22px,3vw,34px)',fontWeight:400,margin:'12px 0 6px'}}>Push to talk preview</h2>
    <p className="feature-muted">Every step uses fixed synthetic text and bytes. No microphone permission, model request, speech synthesis, or sound occurs.</p>
    <div className="feature-toolbar" style={{marginTop:18}}>
      <label className="feature-field">Fixture outcome
        <select aria-label="Voice fixture outcome" value={fixture.scenario} disabled={fixture.busy}
          onChange={event=>fixture.setScenario(event.target.value as FixtureScenario)}>
          {SCENARIOS.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
      <span role="status" aria-live="polite" style={{alignSelf:'center',color:'#e9c4d5'}}>{LABELS[state.phase]}</span>
    </div>
    <div className="feature-actions" style={{marginTop:18}}>
      {terminal && <button className="feature-button" type="button" onClick={fixture.start}>Press to talk · fixture</button>}
      {state.phase==='listening' && <button className="feature-button" type="button" onClick={fixture.release}>Release to review</button>}
      {state.phase==='transcribing' && <button className="feature-button" type="button" onClick={fixture.finishTranscription}>Complete fixture transcription</button>}
      {state.phase==='thinking' && <button className="feature-button" type="button" onClick={fixture.finishThinking}>Complete fixture response</button>}
      {state.phase==='synthesizing' && <button className="feature-button" type="button" onClick={fixture.finishSynthesis}>Complete fixture synthesis</button>}
      {state.phase==='playback_ready' && <button className="feature-button" type="button" onClick={fixture.startPlayback}>Start simulated playback</button>}
      {state.phase==='speaking' && <button className="feature-button" type="button" onClick={fixture.finishPlayback}>End simulated playback</button>}
      {fixture.busy && <button className="feature-button" type="button" onClick={fixture.cancel}>Stop and cancel</button>}
      {fixture.active && terminal && <button className="feature-button" type="button" onClick={fixture.reset}>Clear fixture</button>}
    </div>
    <p className="feature-muted" style={{marginTop:16}}>Permission: {state.phase==='permission' ? 'simulated request pending' : state.reason==='permission_denied' ? 'simulated denial' : fixture.active ? 'simulated grant' : 'not requested'}</p>
    {fixture.transcript && <div style={{marginTop:14}}><small className="eyebrow">TRANSCRIPTION PREVIEW · SYNTHETIC</small><p>{fixture.transcript}</p></div>}
    {fixture.answer && <div style={{marginTop:14}}><small className="eyebrow">RESPONSE · SYNTHETIC</small><p>{fixture.answer}</p></div>}
    {state.reason && <p role="alert" style={{marginTop:16,color:'#e9c4d5'}}>{state.reason==='resource_deferred' ? 'The simulated resource request was deferred. Nothing will retry automatically.' : state.reason==='disconnected' ? 'The simulated connection ended. Start another fixture after checking the local service.' : `Fixture stopped: ${state.reason.replaceAll('_',' ')}.`}</p>}
  </section>;
}
