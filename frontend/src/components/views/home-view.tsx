'use client';

import { useState } from 'react';
import { getHomeSummary } from '@/lib/simulation/home-summary';
import { useSimulation } from '@/lib/simulation/store';
import { HomeStage } from '@/components/home/home-stage';
import { ContextPanel } from '@/components/home/context-panel';

export function HomeView() {
  const { state } = useSimulation();
  const [contextOpen, setContextOpen] = useState(true);
  const { dueToday, approvals } = getHomeSummary(state);
  const summary = `${dueToday.length} due today · ${approvals.length} waiting for you`;

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col gap-3 p-3 lg:flex-row">
      <HomeStage summary={summary} contextOpen={contextOpen} onToggleContext={() => setContextOpen((open) => !open)} />
      {contextOpen ? <ContextPanel /> : null}
    </div>
  );
}
