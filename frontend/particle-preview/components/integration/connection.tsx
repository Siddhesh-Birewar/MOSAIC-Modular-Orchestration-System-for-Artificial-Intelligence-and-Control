'use client';
import { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef, type ReactNode } from 'react';
import { BackendProvider, DemoProvider } from '@/lib/integration/providers';
import type { Snapshot, Result } from '@/lib/integration/types';
import { decorativeRenderingPaused, observeDecorativeVisibility } from '@/lib/native-lifecycle';
import { capabilityFor } from '@/lib/integration/capabilities';
type State = {
    snapshot: Snapshot | null;
    mode: 'live' | 'demo';
    pending: boolean;
    error: string | null;
    refresh: () => void;
    setMode: (mode: 'live' | 'demo') => void;
};
const Context = createContext<State | null>(null);
export function ConnectionBoundary({ children }: {
    children: ReactNode;
}) {
    const [mode, setMode] = useState<'live' | 'demo'>('live'), [snapshot, setSnapshot] = useState<Snapshot | null>(null), [pending, setPending] = useState(false), [error, setError] = useState<string | null>(null), [revision, setRevision] = useState(0);
    const request = useRef<AbortController | null>(null);
    const refresh = useCallback(() => { request.current?.abort(); setRevision(v => v + 1); }, []);
    const changeMode = useCallback((next: 'live' | 'demo') => { request.current?.abort(); setSnapshot(null); setError(null); setMode(next); }, []);
    useEffect(() => {
        let disposed = false, timer: ReturnType<typeof setTimeout> | undefined;
        const provider = mode === 'live' ? new BackendProvider() : new DemoProvider();
        async function load() {
            if (disposed || decorativeRenderingPaused())
                return;
            const controller = new AbortController();
            request.current = controller;
            setPending(true);
            let recovering = false;
            try {
                const value = await provider.snapshot(controller.signal);
                recovering = !value.runtime.ok || !value.models.ok;
                if (!disposed && !controller.signal.aborted) {
                    setSnapshot(value);
                    setError(null);
                }
            }
            catch (e) {
                recovering = true;
                if (!disposed && !controller.signal.aborted) {
                    setSnapshot(null);
                    setError(e instanceof Error ? e.message : 'unavailable');
                }
            }
            finally {
                if (!disposed && !controller.signal.aborted) {
                    setPending(false);
                    if (mode === 'live')
                        timer = setTimeout(load, recovering ? 5000 : 30000);
                }
            }
        }
        const visibility = () => { clearTimeout(timer); request.current?.abort(); if (!decorativeRenderingPaused())
            void load(); else setPending(false); };
        const disposeVisibility = observeDecorativeVisibility(visibility);
        void load();
        return () => { disposed = true; clearTimeout(timer); request.current?.abort(); disposeVisibility(); };
    }, [mode, revision]);
    const value = useMemo(() => ({ snapshot, mode, pending, error, refresh, setMode: changeMode }), [snapshot, mode, pending, error, refresh, changeMode]);
    return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useConnection() { const c = useContext(Context); if (!c)
    throw Error('ConnectionBoundary required'); return c; }
export const resultLabel = <T,>(value: Result<T> | undefined) => !value ? 'Unavailable' : value.ok ? 'Available' : value.reason.replaceAll('_', ' ');
export function ConnectionControls() {
    const c = useConnection();
    return <><label className="feature-field">Connection mode<select aria-label="Connection mode" value={c.mode} onChange={e => c.setMode(e.target.value as 'live' | 'demo')}><option value="live">Local backend</option><option value="demo">Demo — synthetic data</option></select></label><button className="feature-button" type="button" onClick={c.refresh} disabled={c.pending}>{c.pending ? 'Checking…' : 'Reconnect / refresh'}</button><p className="feature-muted" role="status">{c.mode === 'demo' ? 'Explicit demo mode · synthetic values' : c.error ? `Disconnected · ${c.error}` : c.snapshot?.health.ok ? c.snapshot.runtime.ok?'Local backend and model runtime reachable':'Local backend reachable. Ollama is unavailable.' : 'Local backend unavailable'}</p></>;
}
export function BackendWorkspace({ section, controls = true }: {
    controls?: boolean;
    section: 'models' | 'resources';
}) {
    const c = useConnection(), s = c.snapshot;
    const bytes = (v: number | null | undefined) => v == null ? 'Unavailable' : `${(v / 1024 ** 3).toFixed(2)} GiB`;
    const h = s?.resources.ok ? s.resources.data.host : null;
    const voiceDecision = s?.resources.ok ? s.resources.data.admission.last_voice_decision : null;
    const capability = capabilityFor(section,{demo:c.mode==='demo',connected:section==='models'?s?.models.ok===true:s?.resources.ok===true});
    return <div className="screen-content work-content feature-workspace">
      <div className="work-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR WORKSPACE</div><h1>{section === 'models' ? 'Models' : 'Resources'}<span>.</span></h1><p>{section === 'models' ? 'Discover the models available in your local runtime.' : 'Read the current local resource status.'}</p><span className="capability-line" role="status" data-capability={capability.kind}>{capability.label} · {capability.detail}</span></div></div>
      {controls && <div className="feature-toolbar"><ConnectionControls /></div>}
      <section className="feature-card"><div className="feature-card-body">
        <div className="feature-notice">Health: {resultLabel(s?.health)} · Authentication: {s?.authentication || 'unknown'} · Runtime: {resultLabel(s?.runtime)}</div>
        {section === 'models' ? <>{s?.models.ok ? s.models.data.length ? s.models.data.map(m => <div className="feature-list-row" key={m.name}><span className="feature-list-copy"><strong>{m.name}</strong><small>{m.loaded === null ? 'Loaded state unavailable' : m.loaded ? 'Loaded' : 'Not loaded'} · {bytes(m.size)}</small></span></div>) : <p className="feature-muted">No installed models reported.</p> : <p className="feature-muted">Model discovery unavailable · {resultLabel(s?.models)}</p>}</> : <>
          <p className="feature-muted">Resources: {resultLabel(s?.resources)}</p>
          <dl>{[['CPU', h?.cpu_percent == null ? 'Unavailable' : `${h.cpu_percent}%`], ['Memory available', bytes(h?.available_bytes)], ['Memory total', bytes(h?.total_bytes)], ['Disk free', bytes(h?.disk_free_bytes)], ['Backend RSS', bytes(h?.backend_rss_bytes)], ['Memory pressure', h?.memory_pressure || 'Unavailable'], ['Active model requests', s?.resources.ok ? s.resources.data.active_model_requests ?? 'Unavailable' : 'Unavailable'], ['Resource deferral', s?.resources.ok ? s.resources.data.last_reason || 'None reported' : 'Unavailable']].map(([label, value]) => <div key={String(label)} className="feature-list-row"><dt className="feature-list-copy"><strong>{label}</strong></dt><dd className="feature-badge">{value}</dd></div>)}</dl>
          {voiceDecision && <details className="developer-only"><summary>Last voice admission · {voiceDecision.component} {voiceDecision.stage}</summary><p className="feature-muted">{voiceDecision.admitted?'Admitted':voiceDecision.reason || 'Deferred'} · {bytes(voiceDecision.available_bytes)} available · {bytes(voiceDecision.total_required_bytes)} required · {bytes(voiceDecision.shortfall_bytes)} shortfall · pressure {voiceDecision.memory_pressure} · worker {voiceDecision.worker_ready?'warm':'cold'} · other reservations {bytes(voiceDecision.other_reservations_bytes)} · Ollama resident {voiceDecision.ollama_resident_models?.join(', ') || 'none reported'} · sampled {voiceDecision.sampled_at == null?'unavailable':new Date(voiceDecision.sampled_at*1000).toLocaleTimeString()}</p></details>}
        </>}
      </div></section>
      <div className="feature-disclosure">Last response: {s?.sampledAt || 'Unavailable'}</div>
    </div>;
}
