import { conversation, events, summary, type Conversation, type Summary, type ChatEvent } from './wire.ts';
export interface ChatProvider {
    list(signal?: AbortSignal): Promise<Summary[]>;
    get(id: string, signal?: AbortSignal): Promise<Conversation>;
    create(model: string, signal?: AbortSignal): Promise<Conversation>;
    change(id: string, model: string): Promise<Conversation>;
    reset(id: string): Promise<Conversation>;
    delete(id: string): Promise<void>;
    send(id: string, message: string, requestId: string, signal: AbortSignal,speech?:'stable'|'balanced'): AsyncGenerator<ChatEvent>;
    stop(requestId: string): Promise<void>;
}
export class BackendChatProvider implements ChatProvider {
    private capability: () => string;
    constructor(capability: () => string) { this.capability = capability; }
    async operation(op: string, values: Record<string, unknown> = {}, signal?: AbortSignal): Promise<Response> {
        const response = await fetch('/api/chat/operation', { method: 'POST', cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.any([...(signal ? [signal] : []), AbortSignal.timeout(op === 'send' ? 180000 : 10000)]), headers: { 'Content-Type': 'application/json', 'X-Mosaic-Client': 'i02', 'X-Mosaic-Session': this.capability() }, body: JSON.stringify({ op, requestId: crypto.randomUUID(), ...values }) });
        if (!response.ok) {
            let value;
            try {
                value = await response.json();
            }
            catch { }
            throw Error(value?.error || 'backend_unavailable');
        }
        return response;
    }
    async list(signal?: AbortSignal) { const v = await (await this.operation('list', {}, signal)).json(); if (!Array.isArray(v.conversations))
        throw Error('protocol'); return v.conversations.map(summary); }
    async get(id: string, signal?: AbortSignal) { return conversation(await (await this.operation('get', { id }, signal)).json()); }
    async create(model: string, signal?: AbortSignal) { return conversation(await (await this.operation('create', { model }, signal)).json()); }
    async change(id: string, model: string) { return conversation(await (await this.operation('model', { id, model })).json()); }
    async reset(id: string) { return conversation(await (await this.operation('reset', { id })).json()); }
    async delete(id: string) { await this.operation('delete', { id }); }
    async *send(id: string, message: string, requestId: string, signal: AbortSignal,speech?:'stable'|'balanced') {
        const response = await this.operation('send', { id, message, requestId, reasoning: 'default',...(speech?{speech}:{}) }, signal);
        if (!response.body || !response.headers.get('content-type')?.startsWith('text/event-stream'))
            throw Error('protocol');
        const preflight=/mosaic_preflight;dur=([0-9.]+)/.exec(response.headers.get('server-timing')||'');
        if(preflight&&Number.isFinite(Number(preflight[1])))yield {type:'timing' as const,stage:'preflight' as const,duration_ms:Number(preflight[1])};
        yield* events(response.body,{speech:!!speech});
    }
    async stop(requestId: string) { await this.operation('stop', { requestId }); }
}
/** Distinct in-memory demo store; it never receives real conversation data. */
export class DemoChatProvider implements ChatProvider {
    private rows = new Map<string, Conversation>();
    async list() { return Array.from(this.rows.values()).map(summary); }
    async get(id: string) { const v = this.rows.get(id); if (!v)
        throw Error('conversation_not_found'); return structuredClone(v); }
    async create(model: string) { const row = { id: crypto.randomUUID(), model, created_at: new Date().toISOString(), messages: [] }; this.rows.set(row.id, row); return this.get(row.id); }
    async change(id: string, model: string) { const row = this.rows.get(id); if (!row)
        throw Error('conversation_not_found'); row.model = model; return this.get(id); }
    async reset(id: string) { const row = this.rows.get(id); if (!row)
        throw Error('conversation_not_found'); row.messages = []; return this.get(id); }
    async delete(id: string) { this.rows.delete(id); }
    async *send(id: string, message: string, _requestId: string, signal: AbortSignal): AsyncGenerator<ChatEvent> {
        const row = await this.get(id), text = 'This is an explicit demo response. No real inference was requested.';
        yield { type: 'start', conversation_id: id, model: row.model, turn_id: crypto.randomUUID() };
        for (const token of text.match(/\S+\s*/g) || []) {
            if (signal.aborted)
                throw Error('cancelled');
            await new Promise(r => setTimeout(r, 20));
            yield { type: 'token', text: token };
        }
        const stored = this.rows.get(id)!;
        stored.messages.push({ role: 'user', content: message }, { role: 'assistant', content: text });
        yield { type: 'done', conversation_id: id, model: row.model };
    }
    async stop() { }
}
