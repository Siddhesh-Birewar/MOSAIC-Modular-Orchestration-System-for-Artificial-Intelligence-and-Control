'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowUp, CircleDot, Maximize2, Mic, MicOff, Minimize2, MoreHorizontal, Square } from 'lucide-react';
import { useSendMessage } from '@/lib/simulation/use-send-message';
import { useSimulation } from '@/lib/simulation/store';
import { cn } from '@/lib/cn';

const MUTED_LEVEL = 0;
const DEFAULT_LEVEL = 0.5;

export function AssistantDock() {
  const { state, dispatch } = useSimulation();
  const sendMessage = useSendMessage();
  const [draft, setDraft] = useState('');

  const listening = state.voiceState === 'listening';
  const muted = state.simulatedLevel === MUTED_LEVEL;
  const generating = state.stream !== null;
  const minimized = state.presentation === 'orb';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || generating) return;
    sendMessage(draft);
    setDraft('');
  }

  return (
    <div
      role="toolbar"
      aria-label="Assistant controls"
      className="glass-strong flex w-full max-w-2xl items-center gap-1.5 rounded-full p-1.5"
    >
      <DockButton
        label={listening ? 'Stop listening' : 'Start listening'}
        pressed={listening}
        onClick={() => dispatch({ type: 'setVoiceState', state: listening ? 'idle' : 'listening' })}
      >
        <Mic size={18} aria-hidden="true" />
      </DockButton>
      <DockButton
        label={muted ? 'Unmute input' : 'Mute input'}
        pressed={muted}
        onClick={() => dispatch({ type: 'setSimulatedLevel', level: muted ? DEFAULT_LEVEL : MUTED_LEVEL })}
      >
        {muted ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" className="opacity-0" />}
      </DockButton>

      <form onSubmit={handleSubmit} className="flex min-w-0 flex-1 items-center gap-1.5">
        <label htmlFor="assistant-dock-input" className="sr-only">
          Message MOSAIC
        </label>
        <input
          id="assistant-dock-input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={generating}
          placeholder="Ask MOSAIC anything"
          autoComplete="off"
          className="h-10 min-w-0 flex-1 bg-transparent px-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-60"
        />
        {generating ? (
          <DockButton label="Stop response" onClick={() => dispatch({ type: 'stopGeneration' })}>
            <Square size={16} aria-hidden="true" />
          </DockButton>
        ) : (
          <DockButton label="Send message" type="submit" tone="primary" disabled={!draft.trim()}>
            <ArrowUp size={18} aria-hidden="true" />
          </DockButton>
        )}
      </form>

      <DockButton label="Capture" onClick={() => dispatch({ type: 'navigate', view: 'capture' })}>
        <CircleDot size={18} aria-hidden="true" />
      </DockButton>
      <DockButton
        label={minimized ? 'Expand avatar' : 'Minimize avatar to orb'}
        onClick={() => dispatch({ type: 'setPresentation', mode: minimized ? 'workspace' : 'orb' })}
      >
        {minimized ? <Maximize2 size={18} aria-hidden="true" /> : <Minimize2 size={18} aria-hidden="true" />}
      </DockButton>
      <DockButton label="More actions" onClick={() => dispatch({ type: 'setCommandPalette', open: true })}>
        <MoreHorizontal size={18} aria-hidden="true" />
      </DockButton>
    </div>
  );
}

interface DockButtonProps {
  label: string;
  onClick?: () => void;
  pressed?: boolean;
  type?: 'button' | 'submit';
  tone?: 'default' | 'primary';
  disabled?: boolean;
  children: ReactNode;
}

function DockButton({ label, onClick, pressed, type = 'button', tone = 'default', disabled, children }: DockButtonProps) {
  return (
    <button
      type={type}
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-200 active:scale-95 disabled:pointer-events-none disabled:opacity-40',
        tone === 'primary'
          ? 'bg-accent text-accent-foreground hover:bg-accent-highlight'
          : 'text-muted-foreground hover:bg-foreground/8 hover:text-foreground',
        pressed && tone !== 'primary' && 'bg-accent/20 text-accent-highlight',
      )}
    >
      {children}
    </button>
  );
}
