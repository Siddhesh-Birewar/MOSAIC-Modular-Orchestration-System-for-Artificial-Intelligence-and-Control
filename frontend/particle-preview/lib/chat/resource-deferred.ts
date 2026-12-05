export interface ResourceDeferralCopy {
    title: string;
    explanation: string;
}

const copy: Record<string, ResourceDeferralCopy> = {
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
