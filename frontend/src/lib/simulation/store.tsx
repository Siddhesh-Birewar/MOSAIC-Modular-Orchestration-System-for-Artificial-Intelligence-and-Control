'use client';

import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import { describeApiError, MosaicApiError } from '../contract/errors';
import { createMockProvider } from '../contract/mock-provider';
import type { MosaicProvider } from '../contract/provider';
import { createInitialState, mosaicReducer, type MosaicAction } from './reducer';
import type { MosaicState } from './types';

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

function messageForFailure(error: unknown): string {
  if (error instanceof MosaicApiError) return describeApiError(error.kind);
  return describeApiError('transport');
}

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(mosaicReducer, undefined, createInitialState);
  const provider: MosaicProvider = useMemo(() => createMockProvider(), []);
  const stream = state.stream;
  const isCapturing = state.capture.status === 'recording' || state.capture.status === 'paused';

  useEffect(() => {
    if (!stream) return;
    const controller = new AbortController();
    const { turnId, conversationId, prompt } = stream;

    provider
      .streamChat(
        { message: prompt, conversation_id: conversationId },
        {
          signal: controller.signal,
          onEvent: (event) => dispatch({ type: 'streamEvent', turnId, event }),
        },
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        dispatch({ type: 'streamFailed', turnId, message: messageForFailure(error) });
      });

    return () => controller.abort();
  }, [stream, provider]);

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
