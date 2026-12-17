'use client';
import { useExperience } from '@/components/experience';
import { useEffect, useState, type ReactNode } from 'react';
import { useConnection } from '@/components/integration/connection';
import { admissionBreakdown, formatGiB, resourceDeferralCopy } from '@/lib/chat/resource-deferred';

export function ResourceDeferredNotice({error,model,grant,actions}:{error:string;model:string;grant?:string;actions?:ReactNode}){
    const connection=useConnection();
    const [releasing,setReleasing]=useState(false),[result,setResult]=useState('');
    useEffect(()=>{connection.refresh();setResult('');},[error,model,connection.refresh]);
    const copy=resourceDeferralCopy(error);
    if(!copy)return null;
    const resources=connection.snapshot?.resources.ok?connection.snapshot.resources.data:null;
    const decision=resources?.admission.last_decision;
    const matched=decision?.model===model&&decision.reason===error.split(' · ',1)[0]?decision:null;
    const latest=resources?.admission.assessments.find(row=>row.model===model);
    const available=matched?.available_bytes??null;
    const shortfall=matched?.shortfall_bytes;
    async function release(){
      if(!grant||releasing)return;
      setReleasing(true);
      setResult('');
      try{
        const reply=await fetch('/api/voice/operation',{method:'POST',credentials:'same-origin',signal:AbortSignal.timeout(6500),
          headers:{'X-Mosaic-Client':'i03','X-Mosaic-Session':grant,'X-Mosaic-Voice-Operation':'releaseIdle','X-Mosaic-Voice-Session':crypto.randomUUID()}});
        const data=await reply.json();
        if(!reply.ok)throw Error('release_failed');
        setResult(data.result==='released'?'Idle speech worker released. Review memory before retrying.':
          data.result==='busy'?'Speech is still in use. It was left running.':'No idle speech worker was held.');
        connection.refresh();
      }catch{setResult('Could not verify release. Check the local connection.');}
      finally{setReleasing(false);}
    }
    return <section className="resource-deferred resource-recovery" role="status">
      <h2>{error.startsWith('resource_memory_budget')&&shortfall!=null&&shortfall>0?
        `Model paused · ${formatGiB(shortfall)} more memory needed`:copy.title}</h2>
      <p>{model||'Selected model'}{matched?(matched.resident?' · resident':' · cold load'):''}. Draft kept.</p>
      {matched&&<p>{formatGiB(matched.total_required_bytes)} required · {formatGiB(available)} available at admission</p>}
      {latest&&<p className="resource-summary">Latest assessment · {formatGiB(latest.available_bytes)} available{latest.admitted?' · looks ready for a retry':''}</p>}
      <div className="resource-recovery-actions">
        {actions}
        <button type="button" className="feature-button" onClick={connection.refresh} disabled={connection.pending||releasing}>Refresh reading</button>
        {grant&&<button type="button" className="feature-button" onClick={()=>void release()} disabled={releasing}>{releasing?'Checking worker…':'Release idle speech worker'}</button>}
      </div>
      {result&&<p>{result}</p>}
      <details><summary>Model and memory details</summary>
        <p>{copy.explanation}</p>
        <p>Required memory includes protected headroom. Shared Ollama models stay under the runtime’s control.</p>
        {matched&&<p>Protected headroom {formatGiB(matched.protected_reserve_bytes)} · additional model load {formatGiB(matched.additional_model_bytes)} · request allocation {formatGiB(matched.request_allowance_bytes)}</p>}
        {!!resources?.resident_models?.length&&<p>Resident models · {resources.resident_models.map(row=>row.name).join(', ')}</p>}
      </details>
    </section>;
}

export function ResourceAssessmentNotice({ model }: { model: string }) {
    const {developer}=useExperience();
    const connection = useConnection();
    const resources = connection.snapshot?.resources.ok ? connection.snapshot.resources.data : null;
    const assessment = resources?.admission.assessments.find(value => value.model === model);
    if (!assessment) return <p role="status" style={{color:'var(--text-secondary)',fontSize:12,lineHeight:1.55,margin:'4px 0'}}>
      Resource assessment for {model} is unavailable. Refresh the reading before sending.
      <button type="button" className="resource-deferred-refresh" style={{marginLeft:8}} onClick={connection.refresh} disabled={connection.pending}>{connection.pending ? 'Refreshing…' : 'Refresh assessment'}</button>
    </p>;
    if(!developer)return <p role="status" className="resource-summary">{assessment.admitted ? 'Ready for this model' : `Memory limited · needs ${formatGiB(assessment.total_required_bytes)}, ${formatGiB(assessment.available_bytes)} available (${formatGiB(assessment.shortfall_bytes)} short)`} <button type="button" className="resource-deferred-refresh" onClick={connection.refresh} disabled={connection.pending}>Refresh</button></p>;
    const time = assessment.sampled_at == null ? 'unknown time' : new Date(assessment.sampled_at * 1000).toLocaleTimeString();
    const breakdown = admissionBreakdown(assessment);
    return <p role="status" style={{color:'var(--text-secondary)',fontSize:12,lineHeight:1.55,margin:'4px 0'}}>Resource assessment for {model} at {time}: {formatGiB(assessment.available_bytes)} available. {breakdown.modelState} {breakdown.threshold} {assessment.admitted ? 'Advisory: admitted at this reading.' : `Advisory: ${(assessment.reason || 'unavailable').replaceAll('_',' ')}; shortfall ${formatGiB(assessment.shortfall_bytes)}.`} The backend makes a fresh decision at submission. <button type="button" className="resource-deferred-refresh" style={{marginLeft:8}} onClick={connection.refresh} disabled={connection.pending}>{connection.pending ? 'Refreshing…' : 'Refresh assessment'}</button></p>;
}
