/** I01 subset and versioned resource decisions from contract 1.0.3. */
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
    admission: { version: 1; last_decision: AdmissionDecision | null; last_voice_decision: VoiceAdmissionDecision | null; assessments: AdmissionDecision[] };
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
    resident_models?: {name:string;size_bytes:number|null}[];
}
export interface AdmissionDecision {
    model: string;
    sampled_at: number | null;
    available_bytes: number | null;
    model_estimate_bytes: number | null;
    additional_model_bytes: number | null;
    request_allowance_bytes: number | null;
    protected_reserve_bytes: number | null;
    other_reservations_bytes: number | null;
    resident: boolean;
    context_window_tokens: number | null;
    total_required_bytes: number | null;
    shortfall_bytes: number | null;
    memory_pressure: string;
    cpu_percent: number | null;
    reason: string | null;
    admitted: boolean;
}
export interface VoiceAdmissionDecision {
    component: 'whisper' | 'kokoro';
    stage: string;
    sampled_at: number | null;
    available_bytes: number | null;
    incremental_worker_bytes: number | null;
    protected_reserve_bytes: number | null;
    independent_worker_floor_bytes: number | null;
    other_reservations_bytes: number | null;
    total_required_bytes: number | null;
    shortfall_bytes: number | null;
    memory_pressure: string;
    worker_ready: boolean;
    ollama_residency_sampled_at: number | null;
    ollama_resident_models: string[] | null;
    reason: string | null;
    admitted: boolean;
}
export interface Snapshot {
    contract: '1.0.3';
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
