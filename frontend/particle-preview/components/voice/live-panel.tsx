'use client';

import type { LiveVoiceController } from './use-voice-live';
import { useChat } from '@/components/chat/state';
import { ResourceAssessmentNotice } from '@/components/chat/resource-deferred-notice';

const labels = {
  idle:'Ready', permission:'Requesting microphone permission', listening:'Listening',
  transcribing:'Thinking', thinking:'Thinking', synthesizing:'Thinking',
  playback_ready:'Audio ready', speaking:'Speaking', deferred:'Resource deferred',
  disconnected:'Disconnected', cancelled:'Stopped', error:'Voice stopped',
} as const;
const voiceIssue: Record<string,string> = {
  kokoro_assets_missing:'Approved Kokoro model or Bella voice assets are missing from the local cache. Restore the existing offline cache, then check voice again; no fallback is enabled.',
  kokoro_runtime_missing:'The approved MLX neural voice environment is unavailable. Restore the existing mosaic-voice environment, then check voice again.',
  resource_voice_memory:'Neural voice is deferred by protected memory admission. Keep the draft and refresh the assessment later.',
  kokoro_synthesis_unavailable:'Kokoro synthesis did not complete. Open Settings → Advanced → Diagnostics and retry only after the cause is resolved.',
  voice_provider_mismatch:'The local voice provider does not match approved Kokoro/Bella. Restart the updated MOSAIC app; macOS speech was not substituted.',
  stt_unavailable:'Local speech recognition is unavailable. Check the existing Whisper installation.',
  voice_backend_unavailable:'Local voice service is disconnected. Restart MOSAIC.',
};

export function microphoneLabel(voice:LiveVoiceController):string {
  if(voice.microphoneStatus)return voice.microphoneStatus;
  if(voice.micTesting)return 'Microphone test in progress';
  if(voice.wake?.microphone_active)return 'Hey MOSAIC · microphone active';
  if(voice.state.phase==='listening')return 'Voice interaction · microphone active';
  if(voice.wake?.microphone_owner==='capture')return 'Microphone reserved for lecture recording';
  if(voice.wake?.microphone_owner==='dictation')return 'Microphone reserved for dictation';
  if(voice.wake?.microphone_owner)return 'Microphone reserved';
  if(voice.wake?.phase==='audio_paused'||voice.wake?.phase==='paused')return 'Wake temporarily suspended';
  if(!voice.wake&&!voice.sttReady)return 'Microphone readiness unavailable';
  return 'Microphone idle · Listen to activate';
}

export function LiveVoicePanel({ voice }: { voice: LiveVoiceController }) {
  const chat = useChat();
  const wakeHelp:Record<string,string> = {
    wake_repeat_phrase:'The wake phrase did not pass verification. Record again and say only “Hey MOSAIC.”',
    wake_phrase_not_recognized:'Speech was captured, but the wake phrase was not recognized. Record again and say “Hey MOSAIC” clearly.',
    wake_phrase_not_heard:'No wake phrase was heard. Wait for the recorder to start, then say “Hey MOSAIC.”',
    wake_phrase_has_instruction:'For enrollment, say only “Hey MOSAIC.” Save the instruction for the wake test.',
    wake_sample_duration:'The recording was too short or too long. Say “Hey MOSAIC” once at a normal pace.',
    wake_sample_mismatch:'This sample differed from your saved profile. Try speaking at the same distance and pace.',
    wake_examples_differ:'The two examples sounded too different. Repeat the second example at the same pace.',
    wake_audio_overrun:'Audio arrived too quickly to process. Try recording the example again.',
    wake_microphone_unavailable:'The audio worker could not use the microphone. Check macOS microphone access and the input device.',
  };
  const terminal = ['idle','deferred','disconnected','cancelled','error'].includes(voice.state.phase);
  const blocked = voice.state.phase === 'playback_ready' && voice.diagnostics.at(-1)?.stage === 'playback_blocked';
  const speakerBlocked = blocked && voice.diagnostics.at(-1)?.source === 'speaker_test';
  return <section aria-label="Voice settings" style={{marginTop:24,padding:'24px 28px',borderRadius:28,border:'1px solid rgba(255,255,255,.12)',background:'linear-gradient(140deg,rgba(255,255,255,.07),rgba(255,255,255,.015))',boxShadow:'0 22px 60px rgba(0,0,0,.22)',backdropFilter:'blur(18px)'}}>
    <h2>Voice</h2>
    <p> Bella · English · Local audio</p>
    {chat.desktop&&<section className="settings-group" aria-label="Wake word">
      <h3>Hey MOSAIC</h3>
      <div className="feature-actions">
        <button className="feature-button" onClick={()=>void voice.microphoneOff()}>Turn off microphone</button>
        {voice.wake?.master_off&&<button className="feature-button" onClick={()=>void voice.reactivateMicrophone()}>Re-enable microphone</button>}
      </div>
      <p role="status">{microphoneLabel(voice)}</p>
      <div className="feature-actions"><button className="feature-button" disabled={voice.busy||voice.rearming||!voice.wakeAvailable||voice.wake?.master_off} onClick={()=>void voice.testMicrophone()}>Test microphone</button>
        {voice.micTesting&&<button className="feature-button" onClick={()=>voice.cancel()}>Stop test</button>}
      </div>
      {voice.micTestResult&&<p role="status">{voice.micTestResult}</p>}
      {!voice.wake?<p role="status">Connecting to the local wake service…</p>:<>
        <label className="motion-setting"><span>Hey MOSAIC</span><input type="checkbox" checked={voice.wakeEnabled} disabled={voice.wake.master_off}
          onChange={event=>voice.setWakePreferences({enabled:event.target.checked})}/></label>
        <div className="feature-actions">
          <button className="feature-button" disabled={!voice.wakeEnabled&&!voice.wake.preferences.continuous}
            onClick={voice.useOnDemandActivation}>Use Siri or manual activation</button>
        </div>
        {!voice.wakeEnabled&&!voice.wake.preferences.continuous&&!voice.wake.master_off&&<p>MOSAIC listens on demand. Use Listen or ⌘⇧Space. A macOS Shortcuts action can open an installed MOSAIC app through Siri.</p>}
        {voice.wake.phase==='audio_paused'&&<p role="status">Wake paused while the system microphone changes or is unavailable. It resumes when the shared input is ready.</p>}
        <p role="status">{voice.wake.phase==='error'?'Wake check failed':`Detector ${voice.wake.phase.replaceAll('_',' ')}`}</p>
        <label className="motion-setting"><span>Automatically listen on startup</span><input type="checkbox" checked={voice.wake.preferences.startup}
          onChange={event=>voice.setWakePreferences({startup:event.target.checked})}/></label>
        <label className="motion-setting"><span>Listen while minimized or unfocused</span><input type="checkbox" checked={voice.wake.preferences.background}
          onChange={event=>voice.setWakePreferences({background:event.target.checked})}/></label>
        <label className="motion-setting"><span>Activation sound</span><input type="checkbox" checked={voice.wake.preferences.sound}
          onChange={event=>voice.setWakePreferences({sound:event.target.checked})}/></label>
        <label className="feature-field">Wake sensitivity<select value={voice.wake.preferences.sensitivity}
          onChange={event=>voice.setWakePreferences({sensitivity:event.target.value as 'low'|'normal'|'high'})}>
          <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option>
        </select></label>
        <p>Voice profile · {voice.wake.examples}/2 examples. Enrollment saves derived features on this Mac. Speak only “Hey MOSAIC” for each example.</p>
        <div className="feature-actions">
          {voice.wake.examples<2&&<button className="feature-button" disabled={voice.wake.master_off||voice.busy||['starting','training','checking'].includes(voice.wake.phase)}
            onClick={()=>void voice.updateWake('train',{consent:true})}>Record and save example {voice.wake.examples+1}</button>}
          {voice.wake.examples===2&&<button className="feature-button" disabled={voice.wake.master_off||voice.busy||['starting','testing','checking'].includes(voice.wake.phase)}
            onClick={()=>void voice.updateWake('test')}>Test wake phrase</button>}
          {voice.wake.examples>0&&<button className="feature-button" onClick={()=>void voice.updateWake('retrain')}>Retrain voice</button>}
          {voice.wake.examples>0&&<button className="feature-button" onClick={()=>void voice.updateWake('delete')}>Delete voice profile</button>}
        </div>

        <details><summary>Wake controls</summary><div className="feature-actions">
          <button className="feature-button" disabled={!voice.wakeEnabled||voice.wake.examples!==2} onClick={()=>void voice.updateWake('arm')}>Arm</button>
          <button className="feature-button" onClick={()=>void voice.updateWake('disarm')}>Disarm</button>
        </div></details>
        {voice.wake.last_detected!==null&&<p>Last verified “Hey MOSAIC” · {new Date(voice.wake.last_detected*1000).toLocaleTimeString()}</p>}
      </>}
      <details><summary>Last wake command diagnostics</summary>
        <p>Private to this view. Cleared after one minute.</p>
        <dl>
          <dt>Wake phrase</dt><dd>{voice.wake?.last_detected?'Detected':'Waiting for detection'}</dd>
          <dt>Wake state</dt><dd>{voice.wakeStatus.replaceAll('_',' ')}</dd>
          {chat.wakeDiagnostics&&<>
            <dt>Recognized instruction</dt><dd>{chat.wakeDiagnostics.raw}</dd>
            <dt>Normalized instruction</dt><dd>{chat.wakeDiagnostics.trace?.normalized||'Unavailable'}</dd>
            <dt>Matched action</dt><dd>{chat.wakeDiagnostics.trace?.action||'None'}</dd>
            <dt>Authorization</dt><dd>{chat.wakeDiagnostics.trace?.authorization.replaceAll('_',' ')||'Unavailable'}</dd>
            <dt>Execution result</dt><dd>{chat.wakeDiagnostics.result}</dd>
            <dt>LLM used</dt><dd>No</dd>
            <dt>Execution duration</dt><dd>{chat.wakeDiagnostics.trace?chat.wakeDiagnostics.trace.duration_ms+' ms':'Unavailable'}</dd>
          </>}
        </dl>
        {chat.wakeDiagnostics&&<button className="feature-button" onClick={chat.clearWakeDiagnostics}>Clear diagnostic</button>}
      </details>
      {voice.wakeReason&&<p role="alert">{wakeHelp[voice.wakeReason]??voice.wakeReason.replaceAll('_',' ')}</p>}
    </section>}
    <label className="feature-field">Input language<select value={voice.inputLanguage} onChange={event=>voice.chooseInputLanguage(event.target.value as 'en'|'hi'|'auto')} disabled={voice.busy}><option value="en">English</option><option value="hi">Hindi</option><option value="auto">Auto detect · try for Hinglish</option></select></label>
    <label className="motion-setting"><span>Continue listening after a voice reply</span><input type="checkbox" checked={voice.wake?.preferences.continuous??voice.continuous} disabled={voice.wake?.master_off} onChange={event=>voice.setContinuous(event.target.checked)}/></label>
    <p>Say “Stop listening” to end this conversation, or “Stop listening completely” to turn off the microphone and Hey MOSAIC. Spoken replies use Bella in English.</p>
    <label className="feature-field">Speaking speed<select aria-label="Speaking speed" value={voice.speed} onChange={e=>voice.setSpeed(Number(e.target.value))} disabled={voice.busy}><option value="0.75">0.75×</option><option value="1">1.0×</option><option value="1.25">1.25×</option></select></label>
    <label className="motion-setting"><span>Speak responses</span><input type="checkbox" checked={voice.speakResponses} onChange={e=>voice.setSpeakResponses(e.target.checked)}/></label>
    <label className="motion-setting"><span>Finish speaking automatically</span><input type="checkbox" checked={voice.automatic} disabled={voice.busy} onChange={e=>voice.setAutomatic(e.target.checked)}/></label>
    <label className="feature-field">Silence before sending<select value={voice.silenceMs} disabled={voice.busy} onChange={e=>voice.setSilenceMs(Number(e.target.value))}><option value="800">0.8 seconds</option><option value="1100">1.1 seconds</option><option value="1500">1.5 seconds</option><option value="2000">2 seconds</option></select></label>
    <details className="developer-only"><summary>Advanced playback</summary><label className="feature-field">Speech delivery<select value={voice.playbackMode} disabled={voice.busy} onChange={event=>voice.setPlaybackMode(event.target.value as 'stable'|'balanced')}><option value="stable">Stable · finish generation first</option><option value="balanced">Balanced · experimental sentence overlap</option></select></label></details>
    <p role="status">{voice.rearming?'Preparing to listen again':labels[voice.state.phase]}</p>
    {voice.noteSave&&<p role={voice.noteSave.status==='saved'?'status':'alert'}>{voice.noteSave.status==='saved'?'The spoken note was saved to Notes.':voice.noteSave.status==='uncertain'?'The note save was interrupted. Check Notes before trying again.':'The answer is in Chat, but the note was not saved. Open Chat and use Save to Notes.'}</p>}
    {voice.unavailableReason && <p role="alert" style={{color:'#e9c4d5'}}>{voiceIssue[voice.unavailableReason] || 'Voice is unavailable. Review the local service diagnostics.'}</p>}

    <div className="feature-actions" style={{marginTop:18}}>
      <button className="feature-button" type="button" disabled={voice.busy || voice.speakerPreparing} onClick={() => void voice.prepareSpeaker()}>{voice.speakerPreparing ? 'Preparing speaker sample…' : 'Prepare speaker preview'}</button>
      <button className="feature-button" type="button" disabled={!chat.unlocked || !voice.speakerReady || voice.busy} onClick={voice.testSpeaker}>Preview Bella</button>
      {terminal && <button className="feature-button" type="button" disabled={!chat.unlocked || chat.busy || voice.speakerPreparing || !voice.sttReady} onClick={()=>voice.start()}>Start microphone</button>}
      {voice.state.phase === 'listening' && <button className="feature-button" type="button" onClick={voice.release}>Release and send</button>}
      {voice.state.phase === 'playback_ready' && <button className="feature-button" type="button" onClick={voice.speakResponse}>{speakerBlocked ? 'Play speaker test' : 'Speak response'}</button>}
      {terminal && voice.responseReady && <button className="feature-button" type="button" disabled={!chat.unlocked} onClick={voice.replayResponse}>Replay response</button>}
      {voice.busy && <button className="feature-button" type="button" onClick={() => voice.cancel('owner_stop')}>Stop and cancel</button>}
    </div>
    {!chat.unlocked && <p className="feature-muted">Connect your local session to use voice.</p>}
    {!chat.model && <p className="feature-muted">Select a chat model first.</p>}
    {blocked && <p role="alert" style={{color:'#e9c4d5'}}>Playback needs a direct click. Press {speakerBlocked ? 'Play speaker test' : 'Speak response'} to start the already synthesized audio.</p>}
    {voice.microphoneIssue&&<div role="alert"><p>{voice.microphoneIssue}</p><button onClick={()=>void voice.retryMicrophoneCleanup()}>Retry verified microphone cleanup</button></div>}{voice.state.reason && <p role="alert" style={{marginTop:16,color:'#e9c4d5'}}>{voice.state.reason === 'resource_deferred' ? 'Memory admission deferred the request. No automatic retry. Your transcript remains visible.' : voice.state.reason === 'microphone_interrupted' ? 'The microphone was interrupted. Start Listen again when it is available.' : voice.state.reason === 'transcription_language_mismatch' ? 'The transcript did not match this language. Review the recognized text and try Hindi or Auto for mixed speech.' : voice.state.reason === 'microphone_busy' ? 'Another MOSAIC session owns the microphone. Stop that recording first.' : voice.state.reason === 'microphone_cleanup_unverified' ? 'Microphone cleanup is unconfirmed. Recording remains blocked.' : voice.state.reason === 'permission_denied' ? 'Microphone permission was denied. You can retry after allowing this application.' : voice.state.reason === 'playback_not_allowed' ? 'Audio playback needs a direct click. Press Replay response.' : `Voice stopped: ${voice.state.reason.replaceAll('_',' ')}.`}</p>}

  </section>;
}

export function VoiceDiagnostics({voice}:{voice:LiveVoiceController}) {return <><p>Configured: Kokoro / af_bella / English / {voice.speed}×. Last synthesis: {voice.activeProvider ? "Kokoro / af_bella" : "none"}.</p>
    <details style={{marginTop:18}}><summary>Audio diagnostics · no content stored</summary>
      {voice.timings.length>0&&<ol aria-label="Response timing diagnostics">{voice.timings.map((event,index)=><li key={index}>{event.requestId.slice(0,8)} · {event.stage.replaceAll('_',' ')} · {event.durationMs.toFixed(1)} ms · offset {event.offsetMs.toFixed(1)} ms{event.context?.cold!==undefined?` · ${event.context.cold?'cold':'resident'} admission`:''}{event.context?.contextTokens?` · ${event.context.contextTokens} tokens`:''}</li>)}</ol>}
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
</>;}
