import type { PrivateProductivityClient } from '../productivity/client.ts';

/** Only an explicit spoken note request authorizes a Notes write. */
export function requestsVoiceNote(text:string):boolean {
  const request=text.trim().replace(/^(?:hey\s+)?mosaic[\s,:-]+/i,'');
  if(request.length>1000)return false;
  const directive=request.replace(/^(?:(?:please|can you|could you|would you|i want you to|i would like you to)\s+)+/i,'');
  return /^(?:make|create|write|prepare|take|save)\s+(?:me\s+)?(?:(?:a|some|the)\s+)?(?:(?:short|brief)\s+)?(?:note|notes|summary)\b/i.test(directive)
    || /^(?:i\s+(?:want|need)|give\s+me)\s+(?:some\s+)?(?:(?:short|brief)\s+)?(?:note|notes|summary)\b/i.test(directive)
    || /^summari[sz]e\b.{0,300}\b(?:save|put)\s+(?:it|this|the\s+summary)\s+(?:in|to)\s+(?:my\s+)?notes\b/i.test(directive);
}

export async function saveSpokenNote(
  client:Pick<PrivateProductivityClient,'status'|'createNote'>,
  request:string,
  answer:string,
  requestId?:string,
  signal?:AbortSignal,
):Promise<{id:string;storage:'persistent'|'disposable'|null;title:string}> {
  if(!requestsVoiceNote(request))throw Error('note_intent_required');
  const content=answer.trim();
  if(!content||content.length>50000)throw Error('invalid_note');
  const status=await client.status();
  if(signal?.aborted)throw Error('cancelled');
  if(!status.unlocked)throw Error('productivity_locked');
  const title=/\bsummary\b/i.test(request)?'Voice summary':'Voice note';
  const saved=await client.createNote({title,content,category:'Voice',subject_id:null,tags:['voice'],archived:false},requestId,signal);
  if(!saved.id)throw Error('note_receipt_missing');
  return {id:saved.id,storage:status.storage,title};
}

export type VoiceNoteOutcome={status:'not_requested'|'saved'|'failed'|'uncertain';reply:string;storage?:'persistent'|'disposable'|null};

/** Never make a spoken success claim before an actual private Notes receipt. */
export async function finishSpokenNote(
  client:Pick<PrivateProductivityClient,'status'|'createNote'>,
  request:string,
  answer:string,
  signal:AbortSignal,
  requestId?:string,
):Promise<VoiceNoteOutcome> {
  if(!requestsVoiceNote(request)||signal.aborted)return {status:'not_requested',reply:answer};
  let receipt:Awaited<ReturnType<typeof saveSpokenNote>>;
  try {receipt=await saveSpokenNote(client,request,answer,requestId,signal);}
  catch(error) {
    const code=error instanceof Error?error.message:'';
    if(signal.aborted||['backend_unavailable','note_receipt_missing','note_readback_failed'].includes(code))
      return {status:'uncertain',reply:'I could not verify the note save. Check Notes before trying again.'};
    return {status:'failed',reply:'I prepared your note in Chat, but could not save it to Notes. Open Chat and choose Save to Notes.'};
  }
  const confirmation=receipt.storage==='persistent'?'Saved to Notes on this Mac.':receipt.storage==='disposable'?'Saved to Notes for this temporary session.':'Saved to Notes.';
  return {status:'saved',storage:receipt.storage,reply:answer+'\n\n'+confirmation};
}
