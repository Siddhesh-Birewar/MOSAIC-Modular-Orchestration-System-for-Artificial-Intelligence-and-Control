import type { AdmissionDecision } from '../integration/types.ts';

export interface ResourceDeferralCopy {
    title: string;
    explanation: string;
}

const copy: Record<string, ResourceDeferralCopy> = {
    resource_shared_context_mismatch: {
        title:'Loaded model has a different context size',
        explanation:'Wait for the shared Ollama runner to go idle, or select another model. MOSAIC leaves the existing runner in place.',
    },
    resource_residency_budget: {
        title:'Loaded models fill the residency budget',
        explanation:'Wait for the shared runner to go idle or choose a model that fits. Your draft is retained.',
    },
    resource_memory_budget: {
        title: 'Not enough available memory',
        explanation: 'The local memory check did not find enough room for this request while preserving its configured safety headroom.',
    },
    resource_memory_pressure: {
        title: 'macOS is under memory pressure',
        explanation: 'MOSAIC paused this request while the system reports elevated memory pressure.',
    },
    resource_telemetry_unavailable: {
        title: 'Memory status is unavailable',
        explanation: 'MOSAIC could not confirm the host memory readings needed to safely start this request.',
    },
};

export function resourceDeferralCopy(error: string): ResourceDeferralCopy | null {
    const reason = error.split(' · ', 1)[0];
    if (!/^resource_[a-z_]{1,80}$/.test(reason)) return null;
    return copy[reason] ?? {
        title: 'MOSAIC paused this request',
        explanation: 'The local resource protection check deferred this request before inference started.',
    };
}

export function formatGiB(bytes: number | null): string {
    return bytes === null ? 'Unavailable' : `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
}
/** Explain the backend's admission arithmetic without treating resident weight as new load. */
export function admissionBreakdown(decision: AdmissionDecision): { modelState: string; threshold: string } {
    const modelState = decision.resident
        ? `Model resident: its allocation is already reflected in available memory; measured resident bytes are not reported. Cold-load model budget ${formatGiB(decision.model_estimate_bytes)} is informational here.`
        : `Model not resident; cold-load model budget ${formatGiB(decision.model_estimate_bytes)}.`;
    const other = decision.other_reservations_bytes ? ` + ${formatGiB(decision.other_reservations_bytes)} other reservations` : '';
    const threshold = `Total admission requirement ${formatGiB(decision.total_required_bytes)} (${formatGiB(decision.additional_model_bytes)} additional model load + ${formatGiB(decision.request_allowance_bytes)} request allowance + ${formatGiB(decision.protected_reserve_bytes)} protected headroom${other}).`;
    return { modelState, threshold };
}
