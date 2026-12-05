'use client';

import type { ReactNode } from 'react';
import { useSimulation } from '@/lib/simulation/store';
import { AssistantPanel } from '@/components/assistant/assistant-panel';
import { Sidebar } from './sidebar';
import { Toolbar } from './toolbar';

export function AppShell({ children }: { children: ReactNode }) {
  const { state } = useSimulation();
  const showAssistantPanel = !state.focusMode && state.view !== 'home' && state.presentation === 'workspace';

  return (
    <div className="relative flex h-dvh overflow-hidden bg-background text-foreground">
      <div aria-hidden="true" className="atmosphere pointer-events-none absolute inset-0" />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-foreground"
      >
        Skip to main content
      </a>
      {state.focusMode ? null : <Sidebar />}
      <div className="flex min-w-0 flex-1 flex-col">
        <Toolbar />
        <div className="flex min-h-0 flex-1">
          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto focus:outline-none">
            {children}
          </main>
          {showAssistantPanel ? <AssistantPanel /> : null}
        </div>
      </div>
    </div>
  );
}
