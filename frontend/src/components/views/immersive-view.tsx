'use client';

import { Minimize2, Maximize2 } from 'lucide-react';
import { VOICE_STATE_LABELS } from '@/lib/assistant/voice-state';
import type { OrbEngineStats } from '@/lib/orb/orb-engine';
import { useSimulation } from '@/lib/simulation/store';
import { Button } from '@/components/ui/button';
import { Pill } from '@/components/ui/primitives';

export function ImmersiveView({ orbStats }: { orbStats: OrbEngineStats | null }) {
  const { state, dispatch } = useSimulation();
  const latestAssistant = [...(state.conversations.find((c) => c.id === state.activeConversationId)?.messages ?? [])]
    .reverse()
    .find((m) => m.role === 'assistant');

  return (
    <div className="pointer-events-none fixed inset-0 z-[35] flex flex-col justify-between p-6">
      <div className="pointer-events-auto flex items-center justify-between">
        <Pill tone="accent">{VOICE_STATE_LABELS[state.voiceState]}</Pill>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => dispatch({ type: 'setPresentation', mode: 'orb' })}>
            <Minimize2 size={14} aria-hidden="true" />
            Minimize to orb
          </Button>
          <Button size="sm" variant="primary" onClick={() => dispatch({ type: 'setPresentation', mode: 'workspace' })}>
            <Maximize2 size={14} aria-hidden="true" />
            Return to workspace
          </Button>
        </div>
      </div>

      <div className="pointer-events-auto mx-auto flex w-full max-w-xl flex-col gap-3 rounded-xl border border-border bg-surface/90 p-4 backdrop-blur">
        <p aria-live="polite" className="min-h-10 text-sm text-foreground">
          {latestAssistant ? latestAssistant.content : 'Ask a question in Chat to see the reply here.'}
        </p>
        {state.settings.showDeveloperPanel && orbStats ? (
          <p className="font-mono text-[11px] text-muted-foreground">
            Renderer: {orbStats.renderer} · {orbStats.particles} particles · {orbStats.frameMs.toFixed(1)} ms frame
          </p>
        ) : null}
      </div>
    </div>
  );
}
