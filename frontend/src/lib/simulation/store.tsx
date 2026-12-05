'use client';

import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import { createInitialState, mosaicReducer, type MosaicAction } from './reducer';
import type { MosaicState } from './types';

const STREAM_INTERVAL_MS = 40;
const CAPTURE_INTERVAL_MS = 1000;

interface SimulationContextValue {
  state: MosaicState;
  dispatch: Dispatch<MosaicAction>;
}

const SimulationContext = createContext<SimulationContextValue | null>(null);

/** Identifiers for records created in event handlers. Not used during render, so hydration stays stable. */
export function createId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(mosaicReducer, undefined, createInitialState);
  const isStreaming = state.stream !== null;
  const isCapturing = state.capture.status === 'recording' || state.capture.status === 'paused';

  useEffect(() => {
    if (!isStreaming) return;
    const timer = window.setInterval(() => dispatch({ type: 'streamTick' }), STREAM_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isStreaming]);

  useEffect(() => {
    if (!isCapturing) return;
    const timer = window.setInterval(() => dispatch({ type: 'captureTick' }), CAPTURE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isCapturing]);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>;
}

export function useSimulation(): SimulationContextValue {
  const context = useContext(SimulationContext);
  if (!context) throw new Error('useSimulation must be used inside SimulationProvider');
  return context;
}
