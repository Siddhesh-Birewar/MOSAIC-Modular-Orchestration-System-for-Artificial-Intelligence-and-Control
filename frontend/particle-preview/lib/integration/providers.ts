import type { ConnectionProvider, Snapshot } from './types';
export class ConnectionError extends Error {
    readonly category: 'timeout' | 'cancelled' | 'unavailable' | 'protocol';
    constructor(category: 'timeout' | 'cancelled' | 'unavailable' | 'protocol') { super(category); this.category = category; }
}
export class BackendProvider implements ConnectionProvider {
    async snapshot(signal: AbortSignal): Promise<Snapshot> {
        try {
            const response = await fetch('/api/connection', { signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]), cache: 'no-store', credentials: 'omit', headers: { 'X-Mosaic-Client': 'i01' } });
            if (!response.ok)
                throw new ConnectionError('unavailable');
            const value = await response.json();
            if (value.contract !== '1.0.3' || value.mode !== 'live' || !value.health || !value.resources || !value.models || !value.runtime)
                throw new ConnectionError('protocol');
            return value as Snapshot;
        }
        catch (e) {
            if (signal.aborted)
                throw new ConnectionError('cancelled');
            if (e instanceof ConnectionError)
                throw e;
            throw new ConnectionError(e instanceof Error && e.name === 'TimeoutError' ? 'timeout' : 'unavailable');
        }
    }
}
/** Explicit fixture mode, never selected because the real provider failed. */
export class DemoProvider implements ConnectionProvider {
    async snapshot(): Promise<Snapshot> {
        return { contract: '1.0.3', mode: 'demo', sampledAt: new Date().toISOString(), health: { ok: true, data: { status: 'ok' } }, runtime: { ok: true, data: { status: 'ok' } }, authentication: 'unknown', models: { ok: true, data: [{ name: 'Demo model (synthetic)', loaded: false, size: null }] }, resources: { ok: false, reason: 'unavailable' }, capabilities: { discovery: true, resources: false } };
    }
}
