'use client';
import { useExperience } from '@/components/experience';
import { useEffect } from 'react';
import { useConnection } from '@/components/integration/connection';
import { admissionBreakdown, formatGiB, resourceDeferralCopy } from '@/lib/chat/resource-deferred';

export function ResourceDeferredNotice({ error, model }: { error: string; model: string }) {
    const {developer}=useExperience();
    const connection = useConnection();
    useEffect(() => { connection.refresh(); }, [error, model, connection.refresh]);
    const copy = resourceDeferralCopy(error);
    if (!copy) return null;
    const resources = connection.snapshot?.resources.ok ? connection.snapshot.resources.data : null;
    const decision = resources?.admission.last_decision;
    const matched = decision?.model === model && decision.reason === error.split(' · ',1)[0] ? decision : null;
    const host = resources?.host;
    const available = matched?.available_bytes ?? host?.available_bytes ?? null;
    const sampledAt = matched?.sampled_at ?? host?.sampled_at;
    const sampleTime = sampledAt == null ? null : new Date(sampledAt * 1000);
    const sampleLabel = sampleTime && Number.isFinite(sampleTime.getTime())
      ? `${matched ? 'Admission' : 'Host sample'} ${sampleTime.toISOString().slice(11, 16)} UTC`
      : 'Latest host sample';
    const reserve = matched?.protected_reserve_bytes ?? resources?.reserve_bytes ?? null;

    return <section className="resource-deferred" role="alert" aria-live="assertive">
      <div className="resource-deferred-copy">
        <span className="resource-deferred-eyebrow">REQUEST PAUSED · LOCAL SAFETY CHECK</span>
        <h2>{copy.title}{model ? ` · ${model}` : ''}</h2>
        <p>{copy.explanation} Your message remains visible in this view; no answer was produced and no automatic retry was started.</p>
      </div>
      <dl className="resource-deferred-metrics">
        <div><dt>Memory required · total with reserve</dt><dd>{formatGiB(matched?.total_required_bytes ?? null)}</dd></div>
        <div><dt>Total unified memory</dt><dd>{formatGiB(host?.total_bytes ?? null)}</dd></div>
        <div><dt>Available memory · {sampleLabel}</dt><dd>{formatGiB(available)}</dd></div>
        {matched?.shortfall_bytes != null && <div><dt>Shortfall</dt><dd>{formatGiB(matched.shortfall_bytes)}</dd></div>}
        {matched && <div><dt>Model state</dt><dd>{matched.resident ? 'Resident · allocation already in available memory' : 'Cold load required'}</dd></div>}
        {developer && matched && <div><dt>Cold-load model budget</dt><dd>{formatGiB(matched.model_estimate_bytes)}</dd></div>}
        {matched && <div><dt>Additional model load / request</dt><dd>{formatGiB(matched.additional_model_bytes)} / {formatGiB(matched.request_allowance_bytes)}</dd></div>}
        {developer && matched && matched.other_reservations_bytes !== null && matched.other_reservations_bytes > 0 && <div><dt>Other reservations</dt><dd>{formatGiB(matched.other_reservations_bytes)}</dd></div>}
        {reserve !== null && <div><dt>Protected headroom</dt><dd>{formatGiB(reserve)}</dd></div>}
      </dl>
      {resources?.resident_models?.length ? <p>Loaded locally · {resources.resident_models.map(row=>row.name+' '+formatGiB(row.size_bytes)).join(', ')}</p> : null}
      <p>Shared Ollama models stay under the runtime’s control. Selecting a smaller model preserves the draft.</p>
      <div className="resource-deferred-footer">
        <span>{matched ? 'Recorded at admission. Refresh updates the advisory only.' : 'Admission reading unavailable; latest host sample shown.'}</span>
        <button type="button" className="resource-deferred-refresh" onClick={connection.refresh} disabled={connection.pending}>
          {connection.pending ? 'Refreshing…' : 'Refresh reading'}
        </button>
      </div>
    </section>;
}

export function ResourceAssessmentNotice({ model }: { model: string }) {
    const {developer}=useExperience();
    const connection = useConnection();
    const resources = connection.snapshot?.resources.ok ? connection.snapshot.resources.data : null;
    const assessment = resources?.admission.assessments.find(value => value.model === model);
    if (!assessment) return <p role="status" style={{color:'#d7bdca',fontSize:12,lineHeight:1.55,margin:'4px 0'}}>
      Resource assessment for {model} is unavailable. Refresh the reading before sending.
      <button type="button" className="resource-deferred-refresh" style={{marginLeft:8}} onClick={connection.refresh} disabled={connection.pending}>{connection.pending ? 'Refreshing…' : 'Refresh assessment'}</button>
    </p>;
    if(!developer)return <p role="status" className="resource-summary">{assessment.admitted ? 'Ready for this model' : `Memory limited · needs ${formatGiB(assessment.total_required_bytes)}, ${formatGiB(assessment.available_bytes)} available (${formatGiB(assessment.shortfall_bytes)} short)`} <button type="button" className="resource-deferred-refresh" onClick={connection.refresh} disabled={connection.pending}>Refresh</button></p>;
    const time = assessment.sampled_at == null ? 'unknown time' : new Date(assessment.sampled_at * 1000).toLocaleTimeString();
    const breakdown = admissionBreakdown(assessment);
    return <p role="status" style={{color:'#d7bdca',fontSize:12,lineHeight:1.55,margin:'4px 0'}}>Resource assessment for {model} at {time}: {formatGiB(assessment.available_bytes)} available. {breakdown.modelState} {breakdown.threshold} {assessment.admitted ? 'Advisory: admitted at this reading.' : `Advisory: ${(assessment.reason || 'unavailable').replaceAll('_',' ')}; shortfall ${formatGiB(assessment.shortfall_bytes)}.`} The backend makes a fresh decision at submission. <button type="button" className="resource-deferred-refresh" style={{marginLeft:8}} onClick={connection.refresh} disabled={connection.pending}>{connection.pending ? 'Refreshing…' : 'Refresh assessment'}</button></p>;
}
