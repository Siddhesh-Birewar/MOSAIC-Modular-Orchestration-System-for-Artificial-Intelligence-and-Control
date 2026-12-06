'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createVoiceFixture, type FixtureScenario } from '@/lib/voice/fixture';
import { VoiceSession, type VoiceState } from '@/lib/voice/session';

const INITIAL: VoiceState = { phase:'idle', reason:null };
type Fixture = ReturnType<typeof createVoiceFixture>;
const BUSY = new Set(['permission','listening','transcribing','thinking','synthesizing','playback_ready','speaking']);

export function useVoiceFixture() {
  const [state, setState] = useState<VoiceState>(INITIAL);
  const [scenario, setScenario] = useState<FixtureScenario>('success');
  const [transcript, setTranscript] = useState('');
  const [answer, setAnswer] = useState('');
  const [active, setActive] = useState(false);
  const sessionRef = useRef<VoiceSession | null>(null);
  const fixtureRef = useRef<Fixture | null>(null);
  const generation = useRef(0);
  const busy = BUSY.has(state.phase);

  const start = useCallback(() => {
    if (sessionRef.current && BUSY.has(sessionRef.current.state.phase)) return;
    const id = ++generation.current;
    const fixture = createVoiceFixture(scenario);
    const session = new VoiceSession(fixture.ports,
      next => { if (generation.current === id) setState(next); },
      { onTranscript: value => { if (generation.current === id) setTranscript(value); },
        onAnswer: value => { if (generation.current === id) setAnswer(value); } });
    fixtureRef.current = fixture;
    sessionRef.current = session;
    setTranscript(''); setAnswer(''); setActive(true);
    void session.run();
  }, [scenario]);

  const cancel = useCallback(() => { sessionRef.current?.cancel(); }, []);
  const reset = useCallback(() => {
    generation.current++;
    sessionRef.current?.cancel();
    sessionRef.current = null; fixtureRef.current = null;
    setState(INITIAL); setTranscript(''); setAnswer(''); setActive(false);
  }, []);
  useEffect(() => () => { generation.current++; sessionRef.current?.cancel(); }, []);

  return {
    state, active, busy, scenario, setScenario, transcript, answer, start, cancel, reset,
    release: () => sessionRef.current?.stopListening(),
    finishTranscription: () => fixtureRef.current?.finishTranscription(),
    finishThinking: () => fixtureRef.current?.finishThinking(),
    finishSynthesis: () => fixtureRef.current?.finishSynthesis(),
    startPlayback: () => fixtureRef.current?.startPlayback(),
    finishPlayback: () => fixtureRef.current?.finishPlayback(),
  };
}

export type VoiceFixtureController = ReturnType<typeof useVoiceFixture>;
