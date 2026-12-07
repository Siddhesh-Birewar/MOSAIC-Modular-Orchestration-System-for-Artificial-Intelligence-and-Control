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
const voiceIssue: Record<string,string> = {
  kokoro_assets_missing:'Approved Kokoro model or Bella voice assets are missing from the local cache. Restore the existing offline cache, then check voice again; no fallback is enabled.',
  kokoro_runtime_missing:'The approved MLX neural voice environment is unavailable. Restore the existing mosaic-voice environment, then check voice again.',
  resource_voice_memory:'Neural voice is deferred by protected memory admission. Keep the draft and refresh the assessment later.',
  kokoro_synthesis_unavailable:'Kokoro synthesis did not complete. Review Audio diagnostics and retry only after the cause is resolved.',
  voice_provider_mismatch:'The local voice provider does not match approved Kokoro/Bella. Restart the updated native acceptance build; macOS speech was not substituted.',
  stt_unavailable:'Local speech recognition is unavailable. Check the existing Whisper installation.',
  voice_backend_unavailable:'Local voice service is disconnected. Restart the disposable native acceptance app.',
};

export function LiveVoicePanel({ voice }: { voice: LiveVoiceController }) {
  const chat = useChat();
  const terminal = ['idle','deferred','disconnected','cancelled','error'].includes(voice.state.phase);
  const blocked = voice.state.phase === 'playback_ready' && voice.diagnostics.at(-1)?.stage === 'playback_blocked';
  const speakerBlocked = blocked && voice.diagnostics.at(-1)?.source === 'speaker_test';
  return <section aria-label="I03 live voice acceptance" style={{marginTop:24,padding:'24px 28px',borderRadius:28,border:'1px solid rgba(255,255,255,.12)',background:'linear-gradient(140deg,rgba(255,255,255,.07),rgba(255,255,255,.015))',boxShadow:'0 22px 60px rgba(0,0,0,.22)',backdropFilter:'blur(18px)'}}>
    <div className="eyebrow"><span className="eyebrow-line"/> I03 / OWNER CONTROLLED · ENGLISH</div>
    <h2 style={{fontSize:'clamp(22px,3vw,34px)',fontWeight:400,margin:'12px 0 6px'}}>Push to talk</h2>
    <p className="feature-muted">Real local speech-to-text, selected local chat model, approved offline Kokoro/Bella speech, and local playback. The microphone starts only when you press Start. Release to submit once.</p>
    <p role="status" aria-live="polite">Voice service: {voice.readiness === 'ready' ? 'ready' : voice.readiness === 'unknown' ? 'not assessed' : 'unavailable'} · {labels[voice.state.phase]}</p>
    <p className="feature-muted">Configured: {voice.configured ? 'Kokoro · af_bella (Bella) · English · 1.0×' : 'Awaiting local voice assessment'}<br />Last verified synthesis: {voice.activeProvider ? 'Kokoro · af_bella (Bella) · English · 1.0×' : 'None verified in this session'}. macOS speech is not an automatic fallback.</p>
    {voice.unavailableReason && <p role="alert" style={{color:'#e9c4d5'}}>{voiceIssue[voice.unavailableReason] || 'Voice is unavailable. Review the local service diagnostics.'}</p>}
    {chat.model && <ResourceAssessmentNotice model={chat.model} />}
    <div className="feature-actions" style={{marginTop:18}}>
      <button className="feature-button" type="button" disabled={voice.busy || voice.speakerPreparing} onClick={() => void voice.assess()}>{voice.speakerPreparing ? 'Preparing speaker sample…' : 'Check voice & prepare speaker test'}</button>
      <button className="feature-button" type="button" disabled={!chat.unlocked || !voice.speakerReady || voice.busy} onClick={voice.testSpeaker}>Test speaker</button>
      {terminal && <button className="feature-button" type="button" disabled={!chat.unlocked || !chat.model || chat.busy || voice.speakerPreparing || voice.readiness !== 'ready'} onClick={voice.start}>Start talking</button>}
      {voice.state.phase === 'listening' && <button className="feature-button" type="button" onClick={voice.release}>Release and send</button>}
      {voice.state.phase === 'playback_ready' && <button className="feature-button" type="button" onClick={voice.speakResponse}>{speakerBlocked ? 'Play speaker test' : 'Speak response'}</button>}
      {terminal && voice.responseReady && <button className="feature-button" type="button" disabled={!chat.unlocked} onClick={voice.replayResponse}>Replay response</button>}
      {voice.busy && <button className="feature-button" type="button" onClick={() => voice.cancel('owner_stop')}>Stop and cancel</button>}
    </div>
    {!chat.unlocked && <p className="feature-muted">Unlock private chat in the Chat workspace first.</p>}
    {!chat.model && <p className="feature-muted">Select Qwen3 1.7B in private chat first.</p>}
    {voice.transcript && <div style={{marginTop:14}}><small className="eyebrow">TRANSCRIPTION PREVIEW</small><p>{voice.transcript}</p></div>}
    {voice.answer && <div style={{marginTop:14}}><small className="eyebrow">RESPONSE</small><p>{voice.answer}</p></div>}
    {blocked && <p role="alert" style={{color:'#e9c4d5'}}>Playback needs a direct click. Press {speakerBlocked ? 'Play speaker test' : 'Speak response'} to start the already synthesized audio.</p>}
    {voice.state.reason && <p role="alert" style={{marginTop:16,color:'#e9c4d5'}}>{voice.state.reason === 'resource_deferred' ? 'Memory admission deferred the request. No automatic retry. Your transcript remains visible.' : voice.state.reason === 'permission_denied' ? 'Microphone permission was denied. You can retry after allowing this application.' : voice.state.reason === 'playback_not_allowed' ? 'Audio playback needs a direct click. Press Replay response.' : `Voice stopped: ${voice.state.reason.replaceAll('_',' ')}.`}</p>}
    <details style={{marginTop:18}}><summary>Audio diagnostics · no content stored</summary>
      <ol aria-label="Audio stage diagnostics" style={{paddingLeft:22,lineHeight:1.7}}>{voice.diagnostics.map((event,index) =>
        <li key={index}>{event.source === 'speaker_test' ? 'Speaker test' : 'Response'} · {event.stage.replaceAll('_',' ')}
          {event.audio && ` · ${event.audio.mimeType} · ${event.audio.bytes} bytes · ${event.audio.durationSeconds}s · ${event.audio.sampleRate} Hz · RMS ${event.audio.rms} · peak ${event.audio.peak}`}
          {event.synthesisSeconds !== undefined && ` · synthesis ${event.synthesisSeconds}s`}
          {event.audioReadyMs !== undefined && ` · first playable audio ${event.audioReadyMs}ms`}
          {event.sampledMinAvailableBytes !== undefined && ` · sampled available minimum ${Math.round(event.sampledMinAvailableBytes / 1048576)} MiB`}
          {event.mlxPeakBytes !== undefined && ` · MLX peak ${Math.round(event.mlxPeakBytes / 1048576)} MiB (overlaps unified memory)`}
          {event.category && ` · ${event.category.replaceAll('_',' ')}`}</li>)}</ol>
      {voice.diagnostics.length === 0 && <p className="feature-muted">No synthesis or playback attempt has been made in this page session.</p>}
      <p className="feature-muted">A playback-start event confirms the web player started, not that sound reached the selected output device.</p>
    </details>
  </section>;
}
