import type {TimingStage,TimingContext} from '../voice/timing.ts';
export type SpeechSentence={sequence:number;segment_id:string;text:string};
/** Strict, bounded incremental SSE projection. Hidden reasoning/tool fields never escape. */
export type Message = {
    role: 'user' | 'assistant';
    content: string;
};
export type Conversation = {
    id: string;
    model: string;
    created_at: string;
    messages: Message[];
};
export type Summary = Omit<Conversation, 'messages'> & { title?:string };
export type ChatEvent = {type:'timing';stage:TimingStage;duration_ms:number;context?:TimingContext} | {type:'queue';state:'waiting'|'running';wait_ms?:number} | ({type:'speech_segment';language:'en';safety:'tool_free'|'completed_orchestration'} & SpeechSentence) | {
    type: 'start';
    conversation_id: string;
    model: string;
    turn_id: string;
} | {
    type: 'token';
    text: string;
} | {
    type: 'done';
    conversation_id: string;
    model: string;
    completed_response?: Message;
} | {
    type: 'error';
    detail: string;
};
export const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export const modelName = (v: unknown): v is string => typeof v === 'string' && v.length <= 200 && /^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/.test(v) && !v.includes('..');
export function summary(v: unknown): Summary {
    const r = v as Summary;
    if (!r || !uuid(r.id) || !modelName(r.model) || typeof r.created_at !== 'string' || r.created_at.length > 64)
        throw Error('protocol');
    return { id: r.id, model: r.model, created_at: r.created_at, ...(typeof r.title==='string'&&r.title.length<=80?{title:r.title}:{}) };
}
export function conversation(v: unknown): Conversation {
    const r = v as Conversation, base = summary(v);
    if (!Array.isArray(r.messages) || r.messages.length > 4000)
        throw Error('protocol');
    return { ...base, messages: r.messages.map(m => {
            if (!m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 50000)
                throw Error('protocol');
            return { role: m.role, content: m.content };
        }) };
}
export function safeError(v: unknown): string {
    if (typeof v !== 'string')
        return 'backend_error';
    if (/^(cancelled|stream_interrupted|backend_unavailable|timeout|model_not_installed|model_not_allowed|reasoning_unavailable|model_output_limit_no_content|model_reasoning_only|model_empty_response|model_repetitive_response)$/.test(v))
        return v;
    if (/^(resource_[a-z_]{1,80}|i02_resource_policy_required)$/.test(v))
        return v;
    return ({ 'Local inference is busy': 'resource_inference_busy', 'Ollama is unavailable': 'backend_unavailable', 'Ollama request timed out': 'timeout', 'Selected model is not installed': 'model_not_installed', 'Model is not allowed by MOSAIC configuration': 'model_not_allowed', 'Selected reasoning mode is not advertised by the installed model': 'reasoning_unavailable' } as Record<string, string>)[v] || 'backend_error';
}
export async function* events(body: ReadableStream<Uint8Array>,options:{speech?:boolean}={}): AsyncGenerator<ChatEvent> {
    const reader = body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
    let speechSequence=0,spokenChars=0,turn='';
    let buffer = '', bytes = 0, started = false, terminal = false, visible = false, id = '', model = '', content = '';
    try {
        while (true) {
            const next = await reader.read();
            if (next.done) {
                buffer += decoder.decode();
                if (!terminal || buffer.trim())
                    throw Error('incomplete_stream');
                break;
            }
            bytes += next.value.byteLength;
            if (bytes > 2 * 1024 * 1024)
                throw Error('stream_limit');
            buffer += decoder.decode(next.value, { stream: true });
            buffer = buffer.replace(/\r\n/g, '\n');
            let end: number;
            while ((end = buffer.indexOf('\n\n')) >= 0) {
                const frame = buffer.slice(0, end);
                buffer = buffer.slice(end + 2);
                if (frame.length > 256 * 1024)
                    throw Error('stream_limit');
                const lines = frame.split('\n').filter(l => !l.startsWith(':'));
                const types = lines.filter(l => l.startsWith('event:')).map(l => l.slice(6).trim());
                const data = lines.filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n');
                if (!data && !types.length)
                    continue;
                if (terminal || types.length !== 1)
                    throw Error('protocol');
                const value = JSON.parse(data), type = types[0];
                if (type === 'start') {
                    if (started || !uuid(value.conversation_id) || !uuid(value.turn_id) || !modelName(value.model))
                        throw Error('protocol');
                    started = true;
                    id = value.conversation_id;turn=value.turn_id;
                    model = value.model;
                    yield { type, conversation_id: id, model, turn_id: value.turn_id };
                }
                else if (type === 'token') {
                    if (!started || typeof value.text !== 'string' || value.text.length > 50000)
                        throw Error('protocol');
                    visible ||= !!value.text.trim();
                    content += value.text;
                    if(content.length>50000)throw Error('stream_limit');
                    yield { type, text: value.text };
                }
                else if(type==='timing') {
                    if(!started||!['preflight','inference_queue','generation'].includes(value.stage)||!Number.isFinite(value.duration_ms)||value.duration_ms<0)throw Error('protocol');
                    const context:TimingContext={};if(typeof value.context?.cold==='boolean')context.cold=value.context.cold;if(Number.isSafeInteger(value.context?.contextTokens)&&value.context.contextTokens>=512&&value.context.contextTokens<=1000000)context.contextTokens=value.context.contextTokens;
                    yield {type,stage:value.stage,duration_ms:value.duration_ms,...(Object.keys(context).length?{context}:{})};
                }
                else if(type==='queue') {
                    if(!started||!['waiting','running'].includes(value.state)||(value.wait_ms!==undefined&&(!Number.isFinite(value.wait_ms)||value.wait_ms<0)))throw Error('protocol');
                    yield {type,state:value.state,...(value.wait_ms!==undefined?{wait_ms:value.wait_ms}:{})};
                }
                else if(type==='speech_segment') {
                    if(!options.speech||!started||value.sequence!==speechSequence+1||value.segment_id!==`${turn}:${value.sequence}`||value.language!=='en'||!['tool_free','completed_orchestration'].includes(value.safety)||typeof value.text!=='string'||!value.text.trim()||value.text.length>500)throw Error('protocol');
                    speechSequence++;spokenChars+=value.text.length;if(speechSequence>64||spokenChars>1000)throw Error('stream_limit');
                    yield {type,sequence:speechSequence,segment_id:value.segment_id,text:value.text,language:'en',safety:value.safety};
                }
                else if (type === 'done') {
                    if (!started || value.conversation_id !== id || value.model !== model || (value.tool_calls !== undefined && value.tool_calls !== 0))
                        throw Error('protocol');
                    if (!visible)
                        throw Error('model_empty_response');
                    for(const [key,stage] of [['inference_queue_seconds','inference_queue'],['total_duration_seconds','generation']] as const){const seconds=value.metrics?.[key];if(typeof seconds==='number'&&Number.isFinite(seconds)&&seconds>=0)yield {type:'timing',stage,duration_ms:seconds*1000,context:{...(typeof value.metrics?.cold_admission==='boolean'?{cold:value.metrics.cold_admission}:{}),...(Number.isSafeInteger(value.metrics?.effective_context_window_tokens)?{contextTokens:value.metrics.effective_context_window_tokens}:{})}};}
                    terminal = true;
                    const completed = value.completed_response;
                    if(completed !== undefined && (!completed || completed.role!=='assistant' || completed.content!==content))throw Error('protocol');
                    yield { type, conversation_id: id, model, ...(completed ? {completed_response:{role:'assistant',content}} : {}) };
                }
                else if (type === 'error') {
                    terminal = true;
                    yield { type, detail: safeError(value.detail) };
                }
                else
                    throw Error('unexpected_event');
            }
            if (buffer.length > 256 * 1024)
                throw Error('stream_limit');
        }
    }
    finally {
        await reader.cancel().catch(() => { });
        reader.releaseLock();
    }
}
export const frame = (event: ChatEvent) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
