'use client';

import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { VOICE_STATE_LABELS } from '@/lib/assistant/voice-state';
import { useSimulation } from '@/lib/simulation/store';
import { AssistantSlot } from '@/components/avatar/assistant-slot';
import { AssistantDock } from '@/components/avatar/assistant-dock';
import { Button } from '@/components/ui/button';

interface HomeStageProps {
  summary: string;
  contextOpen: boolean;
  onToggleContext: () => void;
}

export function HomeStage({ summary, contextOpen, onToggleContext }: HomeStageProps) {
  const { state } = useSimulation();

  return (
    <section
      aria-label="Assistant stage"
      className="relative min-h-[32rem] min-w-0 flex-[1.85] overflow-hidden rounded-3xl"
    >
      <div aria-hidden="true" className="avatar-light pointer-events-none absolute inset-0" />
      <AssistantSlot className="absolute inset-0" />

      <header className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-4 p-6">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">Assistant</p>
          <p className="mt-1 text-lg font-medium text-foreground" aria-live="polite">
            {VOICE_STATE_LABELS[state.voiceState]}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">{summary}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={contextOpen ? 'Hide context panel' : 'Show context panel'}
          aria-expanded={contextOpen}
          onClick={onToggleContext}
        >
          {contextOpen ? <PanelRightClose size={16} aria-hidden="true" /> : <PanelRightOpen size={16} aria-hidden="true" />}
        </Button>
      </header>

      <div className="absolute inset-x-0 bottom-6 z-10 flex justify-center px-4">
        <AssistantDock />
      </div>
    </section>
  );
}
