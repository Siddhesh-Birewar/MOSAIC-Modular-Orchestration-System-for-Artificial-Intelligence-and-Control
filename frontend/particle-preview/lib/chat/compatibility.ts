import {createHash} from 'node:crypto';
import {uuid} from './wire.ts';

type Upstream=(path:string)=>Promise<Response>;
const verified=new Map<string,{instance:string;revision:number}>();
async function json(response:Response):Promise<Record<string,any>> {
  if(!response.ok)throw Error(response.status===401?'unauthorized':'preflight_unavailable');
  const reader=response.body?.getReader();if(!reader)throw Error('preflight_unavailable');
  const parts:Uint8Array[]=[];let length=0;
  try{while(true){const v=await reader.read();if(v.done)break;length+=v.value.length;if(length>2*1024*1024)throw Error('preflight_unavailable');parts.push(v.value);}}
  finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  const bytes=new Uint8Array(length);let at=0;for(const part of parts){bytes.set(part,at);at+=part.length;}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
export async function verifyCompatibility(backend:string,token:string,upstream:Upstream,speech=false):Promise<void> {
  const key=createHash('sha256').update(backend+'\0'+token).digest('hex');
  // This tiny request is fresh on every turn: a new backend, changed contract or
  // disabled admission invalidates the schema cache before any model dispatch.
  const handshake=await upstream('/integration/session');
  if(handshake.status===404){
    if(speech)throw Error('text_only_backend_required');
    verified.delete(key);
    const [schema,resources]=await Promise.all([upstream('/openapi.json').then(json),upstream('/resources').then(json)]);
    if(schema.components?.schemas?.ChatRequest?.properties?.text_only?.type!=='boolean')throw Error('text_only_backend_required');
    if(resources.policy?.enabled!==true||resources.policy?.exclusive_ollama!==false)throw Error('i02_resource_policy_required');
    return;
  }
  const session=await json(handshake);
  if(!uuid(session.instance_id)||![1,2].includes(session.revision)||session.text_only!==true) {verified.delete(key);throw Error('text_only_backend_required');}
  if(session.policy?.enabled!==true||session.policy?.exclusive_ollama!==false){verified.delete(key);throw Error('i02_resource_policy_required');}
  if(speech&&session.speech_segments!==true)throw Error('text_only_backend_required');
  const cached=verified.get(key);
  if(cached?.instance===session.instance_id&&cached.revision===session.revision)return;
  verified.delete(key);
  const schema=await json(await upstream('/openapi.json'));
  if(schema.components?.schemas?.ChatRequest?.properties?.text_only?.type!=='boolean')throw Error('text_only_backend_required');
  if(session.speech_segments===true&&schema.components?.schemas?.ChatRequest?.properties?.speech_segments?.type!=='boolean')throw Error('text_only_backend_required');
  if(verified.size>=64)verified.delete(verified.keys().next().value!);
  verified.set(key,{instance:session.instance_id,revision:session.revision});
}
