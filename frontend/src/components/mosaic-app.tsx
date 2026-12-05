'use client';

import { useEffect, useRef, useState } from 'react';
import type { OrbEngineStats } from '@/lib/orb/orb-engine';
import { SimulationProvider, useSimulation } from '@/lib/simulation/store';
import { useElementRect } from '@/hooks/use-element-rect';
import { AssistantSlotContext } from '@/components/avatar/assistant-slot';
import { OrbLayer } from '@/components/avatar/orb-layer';
import { AppShell } from '@/components/shell/app-shell';
import { CommandPalette } from '@/components/shell/command-palette';
import { ImmersiveView } from '@/components/views/immersive-view';
import { ViewRenderer } from '@/components/views/view-renderer';

const ORB_STATS_INTERVAL_MS = 500;

export function MosaicApp() {
  return (
    <SimulationProvider>
      <MosaicWorkspace />
    </SimulationProvider>
  );
}

function MosaicWorkspace() {
  const { state, dispatch } = useSimulation();
  const [slotElement, setSlotElement] = useState<HTMLElement | null>(null);
  const [compactPosition, setCompactPosition] = useState<{ x: number; y: number } | null>(null);
  const [orbStats, setOrbStats] = useState<OrbEngineStats | null>(null);
  const lastStatsAt = useRef(0);

  const layoutKey = `${state.view}|${state.presentation}|${state.sidebarCollapsed}|${state.focusMode}`;
  const slotRect = useElementRect(slotElement, layoutKey);
  const { theme } = state.settings;
  const { commandPaletteOpen } = state;

  useEffect(() => {
    const root = document.documentElement;
    const systemLight = window.matchMedia('(prefers-color-scheme: light)');
    const applyTheme = () => {
      root.dataset.theme = theme === 'system' ? (systemLight.matches ? 'light' : 'dark') : theme;
    };
    applyTheme();
    if (theme !== 'system') return;
    systemLight.addEventListener('change', applyTheme);
    return () => systemLight.removeEventListener('change', applyTheme);
  }, [theme]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        dispatch({ type: 'setCommandPalette', open: !commandPaletteOpen });
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [dispatch, commandPaletteOpen]);

  function handleOrbStats(stats: OrbEngineStats) {
    const now = performance.now();
    if (now - lastStatsAt.current < ORB_STATS_INTERVAL_MS) return;
    lastStatsAt.current = now;
    setOrbStats(stats);
  }

  return (
    <>
      <AssistantSlotContext.Provider value={setSlotElement}>
        <AppShell>
          <ViewRenderer view={state.view} orbStats={orbStats} />
        </AppShell>
      </AssistantSlotContext.Provider>

      <OrbLayer
        presentation={state.presentation}
        voiceState={state.voiceState}
        simulatedLevel={state.simulatedLevel}
        slotRect={slotRect}
        compactPosition={compactPosition}
        onCompactPositionChange={setCompactPosition}
        onExpand={() => dispatch({ type: 'setPresentation', mode: 'workspace' })}
        statsEnabled={state.settings.showDeveloperPanel}
        onStats={handleOrbStats}
      />

      {state.presentation === 'immersive' ? <ImmersiveView orbStats={orbStats} /> : null}
      {commandPaletteOpen ? <CommandPalette /> : null}
    </>
  );
}
