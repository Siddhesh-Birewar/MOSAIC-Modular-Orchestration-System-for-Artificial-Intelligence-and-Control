'use client';

import { useEffect, useRef, useState } from 'react';
import { useChat } from './state';
import { SafeMarkdown } from './view';
import { useConnection } from '@/components/integration/connection';
import { chatStatusCopy, visibleMessages } from '@/lib/chat/view-model';
import { formatGiB } from '@/lib/chat/resource-deferred';
import type { LiveVoiceController } from '@/components/voice/use-voice-live';

/** Presentation of the shared conversation while Focus stays in place. */
export function FocusConversation({ voice, onRestoreDraft }: {
  voice?: LiveVoiceController;
  onRestoreDraft: (draft: string) => void;
}) {
  const chat = useChat();
  const connection = useConnection();
  const [code, setCode] = useState('');
  const stream = useRef<HTMLDivElement>(null);
  const messages = visibleMessages(chat.messages).slice(-6);
  const status = chatStatusCopy(chat.error, chat.phase);
  const voiceBusy = voice?.busy === true;
  const playbackReady = voice?.state.phase === 'playback_ready';
  const voiceReason = voice?.state.reason;
  const modelDecision = connection.snapshot?.resources.ok
    ? connection.snapshot.resources.data.admission.last_decision : null;
  const matchingDecision = modelDecision?.model === chat.model &&
    modelDecision.reason === chat.error.split(' · ', 1)[0] ? modelDecision : null;
  useEffect(() => { if (stream.current) stream.current.scrollTop = stream.current.scrollHeight; }, [chat.messages, chat.phase, voice?.transcript]);

  if (!messages.length && !chat.pendingAction && !chat.draft && !status.title &&
      !voiceBusy && !playbackReady && !voiceReason && (chat.demo || chat.unlocked)) return null;

  return <section className="focus-conversation" aria-label="Conversation in Focus">
    {!chat.demo && !chat.unlocked && (chat.desktop
      ? <p role="alert">Private chat is locked. Restart MOSAIC to reconnect.</p>
      : <form className="focus-unlock" onSubmit={event => { event.preventDefault(); const value=code; setCode(''); void chat.unlock(value); }}>
          <label htmlFor="focus-chat-unlock">Unlock private chat</label>
          <input id="focus-chat-unlock" type="password" autoComplete="off" value={code} onChange={event => setCode(event.target.value)} />
          <button type="submit" disabled={!code}>Unlock</button>
        </form>)}
    {messages.length > 0 && <div className="focus-conversation-stream" ref={stream} role="log" aria-label="Recent conversation">
      {messages.map((message, index) => <article key={`${chat.current?.id || 'new'}-${index}`} className="focus-conversation-turn">
        <span>{message.role === 'user' ? 'You' : 'MOSAIC'}</span>
        <div><SafeMarkdown text={message.content} /></div>
      </article>)}
    </div>}
    {voice?.transcript && voiceBusy && !chat.messages.some(message => message.role === 'user' && message.content === voice.transcript) &&
      <p className="focus-conversation-transcript">Heard: {voice.transcript}</p>}
    {chat.pendingAction && <div className="focus-conversation-status" role="status"><strong>Approval needed</strong><p>{chat.pendingAction.prompt}</p><button type="button" disabled={chat.busy} onClick={() => void chat.decideAction(true)}>Allow once</button><button type="button" disabled={chat.busy} onClick={() => void chat.decideAction(false)}>Decline</button></div>}
    {!chat.pendingAction && (voiceBusy || playbackReady) && <div className="focus-conversation-status" role="status"><strong>{voice?.state.phase === 'listening' ? 'Listening' : voice?.state.phase === 'speaking' ? 'Speaking' : playbackReady ? 'Audio ready' : 'Working'}</strong>{voiceBusy && <button type="button" onClick={() => voice?.cancel()}>Stop</button>}{playbackReady && <button type="button" onClick={voice?.speakResponse}>Speak response</button>}</div>}
    {!chat.pendingAction && !voiceBusy && chat.generating && <div className="focus-conversation-status" role="status"><strong>{chat.phase === 'responding' ? 'Responding' : 'Working'}</strong><button type="button" onClick={chat.stop}>Stop</button></div>}
    {!chat.pendingAction && !voiceBusy && !chat.generating && status.title && <div className="focus-conversation-status" role="alert"><strong>{status.title}</strong><p>{status.message}</p>{matchingDecision && <p>{formatGiB(matchingDecision.total_required_bytes)} required · {formatGiB(matchingDecision.available_bytes)} available · {formatGiB(matchingDecision.shortfall_bytes)} short</p>}{status.code.startsWith('resource_') && <button type="button" onClick={connection.refresh} disabled={connection.pending}>Refresh memory reading</button>}</div>}
    {!chat.error && voiceReason && <p className="focus-conversation-status" role="alert">{voiceReason === 'resource_deferred' ? voice?.answer ? 'Answer saved. Speech paused by memory protection.' : 'Voice paused by memory protection. Your transcript is retained.' : voiceReason === 'no_speech' ? 'No speech detected. Try again when ready.' : 'Voice stopped. Try again or review Advanced diagnostics.'}</p>}
    {chat.draft && !chat.busy && <button className="focus-restore" type="button" onClick={() => onRestoreDraft(chat.draft!)}>Restore input</button>}
  </section>;
}
