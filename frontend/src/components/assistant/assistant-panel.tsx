'use client';

import { useState, type FormEvent } from 'react';
import { VOICE_STATE_LABELS } from '@/lib/assistant/voice-state';
import { isEnterToSubmit } from '@/lib/keyboard';
import { useSendMessage } from '@/lib/simulation/use-send-message';
import { useSimulation } from '@/lib/simulation/store';
import type { VoiceState } from '@/lib/simulation/types';
import { AssistantSlot } from '@/components/avatar/assistant-slot';
import { Button } from '@/components/ui/button';

const VOICE_STATES = Object.keys(VOICE_STATE_LABELS) as VoiceState[];

export function AssistantPanel() {
  const { state, dispatch } = useSimulation();
  const sendMessage = useSendMessage();
  const [draft, setDraft] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || state.stream) return;
    sendMessage(draft);
    setDraft('');
  }

  return (
    <aside aria-label="Assistant" className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-border bg-surface p-4">
      <div className="h-72 shrink-0 overflow-hidden rounded-lg border border-border bg-background">
        <AssistantSlot className="h-full" />
      </div>

      <p className="text-sm text-foreground" aria-live="polite">
        {VOICE_STATE_LABELS[state.voiceState]}
      </p>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Simulated voice state
          <select
            value={state.voiceState}
            onChange={(event) => dispatch({ type: 'setVoiceState', state: event.target.value as VoiceState })}
            className="h-9 rounded-md border border-border bg-elevated px-2 text-sm text-foreground"
          >
            {VOICE_STATES.map((voiceState) => (
              <option key={voiceState} value={voiceState}>
                {VOICE_STATE_LABELS[voiceState]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Simulated input level
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={state.simulatedLevel}
            onChange={(event) => dispatch({ type: 'setSimulatedLevel', level: Number(event.target.value) })}
            className="accent-accent"
          />
        </label>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label htmlFor="assistant-quick-ask" className="text-xs text-muted-foreground">
          Ask MOSAIC (simulated)
        </label>
        <textarea
          id="assistant-quick-ask"
          rows={3}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (isEnterToSubmit(event)) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          className="resize-none rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
          placeholder="Ask about your notes, tasks or captures"
        />
        <div className="flex justify-end gap-2">
          {state.stream ? (
            <Button size="sm" onClick={() => dispatch({ type: 'stopGeneration' })}>
              Stop
            </Button>
          ) : null}
          <Button type="submit" size="sm" variant="primary" disabled={!draft.trim() || state.stream !== null}>
            Send
          </Button>
        </div>
      </form>
    </aside>
  );
}
