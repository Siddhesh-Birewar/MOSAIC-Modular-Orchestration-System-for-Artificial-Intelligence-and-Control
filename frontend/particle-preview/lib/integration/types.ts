/** I01 subset verified against contract 1.0.2 and backend/app/api/health.py. */
export type Failure = 'missing_credential' | 'unauthorized' | 'forbidden' | 'capability_disabled' | 'resource_deferred' | 'unavailable' | 'timeout' | 'protocol' | 'cancelled';
export type Result<T> = {
    ok: true;
    data: T;
} | {
    ok: false;
    reason: Failure;
};
export interface Model {
    name: string;
    loaded: boolean | null;
    size: number | null;
}
export interface Resources {
    host: {
        sampled_at: number | null;
        total_bytes: number | null;
        available_bytes: number | null;
        cpu_percent: number | null;
        disk_free_bytes: number | null;
        backend_rss_bytes: number | null;
        memory_pressure: string;
    };
    active_model_requests: number | null;
    reserved_bytes: number | null;
    reserve_bytes: number | null;
    last_reason: string | null;
    policy_enabled: boolean | null;
    residency_available: boolean | null;
}
export interface Snapshot {
    contract: '1.0.2';
    mode: 'live' | 'demo';
    sampledAt: string;
    health: Result<{
        status: 'ok';
    }>;
    runtime: Result<{
        status: 'ok';
    }>;
    authentication: 'authenticated' | 'missing' | 'rejected' | 'forbidden' | 'disabled' | 'unknown';
    models: Result<Model[]>;
    resources: Result<Resources>;
    capabilities: {
        discovery: boolean;
        resources: boolean;
    };
}
export interface ConnectionProvider {
    snapshot(signal: AbortSignal): Promise<Snapshot>;
}
