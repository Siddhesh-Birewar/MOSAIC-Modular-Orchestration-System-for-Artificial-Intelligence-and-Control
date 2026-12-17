'use client';
import type {TimingSink} from '@/lib/voice/timing';
import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback, type ReactNode } from 'react';
import { useConnection } from '@/components/integration/connection';
import { BackendChatProvider, DemoChatProvider, type ChatProvider } from '@/lib/chat/provider';
import {shortcutFeedback} from '@/lib/shortcut-binding';
import {LatestRead} from '@/lib/chat/latest-read';
import { authorizationFailureMessage } from '@/lib/chat/auth-copy';
import { desktopAction, type PendingDesktopAction, type WakeActionTrace } from '@/lib/chat/desktop-action';
import type { Conversation, Message, Summary, SpeechSentence } from '@/lib/chat/wire';
import { VoiceDeferredError, VoiceDisconnectedError } from '@/lib/voice/session';
export type Phase = 'idle' | 'queued' | 'thinking' | 'responding' | 'approval' | 'deferred' | 'cancelled' | 'error' | 'disconnected';
function useController() {
    const connection = useConnection(), demo = connection.mode === 'demo';
    const lastSendError = useRef('');
    const completedVoiceTurn = useRef<string|undefined>(undefined);
    const historyReads=useRef(new LatestRead());
    const capability = useRef(''), generation = useRef(0), lock = useRef(false), active = useRef<{
        controller: AbortController;
        id: string;
        provider: ChatProvider;
    } | null>(null);
    const real = useMemo(() => new BackendChatProvider(() => capability.current), []), synthetic = useMemo(() => new DemoChatProvider(), []), provider = demo ? synthetic : real;
    const [dataMode, setDataMode] = useState(demo);
    const [wakeDiagnostics,setWakeDiagnostics]=useState<{raw:string;trace?:WakeActionTrace;result:string}|null>(null);
    useEffect(()=>{
        if(!wakeDiagnostics)return;
        const timer=setTimeout(()=>setWakeDiagnostics(null),60000);
        return()=>clearTimeout(timer);
    },[wakeDiagnostics]);
    const [pendingAction, setPendingAction] = useState<PendingDesktopAction | null>(null);
    const actionController = useRef<AbortController | null>(null);
    const [desktop,setDesktop]=useState(false);
    const [assessed,setAssessed]=useState(false);
    const [unlocked, setUnlocked] = useState(false), [enabled, setEnabled] = useState(false), [history, setHistory] = useState<Summary[]>([]), [current, setCurrent] = useState<Conversation | null>(null), [messages, setMessages] = useState<Message[]>([]), [phase, setPhase] = useState<Phase>('idle'), [error, setError] = useState(''), [model, setModel] = useState(''), [busy, setBusy] = useState(false), [draft, setDraft] = useState<string | null>(null);
    const savePreferredModel=useCallback((value:string)=>{
        if(desktop&&!demo)try{localStorage.setItem('mosaic-default-conversation-model',value);}catch{}
    },[desktop,demo]);
    useEffect(()=>{
        if(demo||current||model||!assessed)return;
        if(desktop){
            try{
                const saved=localStorage.getItem('mosaic-default-conversation-model');
                if(saved&&['qwen3:1.7b','qwen3:8b','gpt-oss:20b'].includes(saved)){setModel(saved);return;}
            }catch{}
        }
        if(connection.snapshot?.models.ok&&connection.snapshot.models.data.some(row=>row.name==='qwen3:1.7b'))
            setModel('qwen3:1.7b');
    },[assessed,desktop,demo,current,model,connection.snapshot]);
    async function chooseModel(next:string){
        if(!next||lock.current||pendingAction)return;
        if(current){await mutate('model',next);return;}
        setModel(next);
        savePreferredModel(next);
    }
    function revokeCapability() {
        const session = capability.current;
        if (session)
            void fetch('/api/chat/session', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Mosaic-Client': 'i02', 'X-Mosaic-Session': session }, body: JSON.stringify({ lock: true }) }).catch(() => { });
        capability.current = '';
        setUnlocked(false);
        setHistory([]);
        setCurrent(null);
        setMessages([]);
        setPendingAction(null);
    }
    function handleAuthorizationFailure(code: string): boolean {
        const message = authorizationFailureMessage(code);
        if (!message)
            return false;
        revokeCapability();
        setError(message);
        setPhase('error');
        return true;
    }
    async function inspectAuthorization(): Promise<'active' | 'inactive' | 'disabled' | 'misconfigured' | 'unknown'> {
        const session = capability.current;
        if (!session)
            return 'inactive';
        try {
            const response = await fetch('/api/chat/session', { cache: 'no-store', credentials: 'same-origin', headers: { 'X-Mosaic-Client': 'i02', 'X-Mosaic-Session': session } });
            if (response.status === 403)
                return 'misconfigured';
            if (!response.ok)
                return response.status === 401 ? 'inactive' : 'unknown';
            const value = await response.json();
            if (value.enabled !== true)
                return 'disabled';
            return value.unlocked === true ? 'active' : 'inactive';
        }
        catch {
            return 'unknown';
        }
    }
    function recordOperationFailure(error: unknown, fallback = 'unavailable') {
        const code = error instanceof Error ? error.message : fallback;
        if (!handleAuthorizationFailure(code))
            setError(code);
    }
    const stop = useCallback(() => { const a = active.current, action = actionController.current; if (!a && !action)
        return; generation.current++; action?.abort(); actionController.current = null; if (a) { a.controller.abort(); void a.provider.stop(a.id).catch(() => { }); } active.current = null; lock.current = false; setBusy(false); setPhase('cancelled'); setError('Cancelled. Refresh history to reconcile any completed backend turn.'); }, []);
    useEffect(() => {
        if (demo) { setEnabled(false); return; }
        const controller = new AbortController();
        void fetch('/api/chat/session', { cache: 'no-store', credentials: 'same-origin', headers: { 'X-Mosaic-Client': 'i02' }, signal: controller.signal })
            .then(async response => {
                if (response.status === 403) {
                    setError(authorizationFailureMessage('forbidden')!);
                    setPhase('error');
                    return;
                }
                if (!response.ok)
                    throw Error('The local session is unavailable. Refresh this page or restart MOSAIC.');
                const value = await response.json();
                setAssessed(true);setEnabled(value.enabled === true);setDesktop(value.desktop===true);
                if (value.desktop === true && typeof value.session === 'string') {
                    capability.current = value.session; setUnlocked(true);
                    refreshHistoryInBackground(generation.current,real);
                }
                if (value.enabled !== true) {
                    setError(authorizationFailureMessage('chat_disabled')!);
                    setPhase('error');
                }
            })
            .catch(() => { if (!controller.signal.aborted) setError('The local session is unavailable. Refresh this page or restart MOSAIC.'); });
        return () => controller.abort();
    }, [demo, real]);
    useEffect(() => { stop(); lock.current = false; setBusy(false); setDataMode(demo); generation.current++; setCurrent(null); setMessages([]); setHistory([]); setPendingAction(null); setError(''); setPhase('idle'); setModel(''); setDraft(null); const epoch = generation.current; if (demo || capability.current)
        refreshHistoryInBackground(epoch,demo ? synthetic : real); return () => { generation.current++; active.current?.controller.abort(); if (active.current)
        void active.current.provider.stop(active.current.id).catch(() => { }); }; }, [demo, stop, synthetic, real]);
    useEffect(() => { if (demo || !unlocked) return; const timer = setInterval(() => { if(active.current)return; void fetch('/api/chat/session', {credentials:'same-origin',headers:{'X-Mosaic-Client':'i02'}}).then(r=>r.json()).then(v=>{if(v.desktop && v.session) capability.current=v.session;}).catch(()=>{}); }, 60_000); return ()=>clearInterval(timer); }, [demo,unlocked]);
    async function refresh() {
        if(lock.current||pendingAction||(!demo&&!unlocked))return;
        const epoch=generation.current;
        historyReads.current.invalidate();
        try {
            await historyReads.current.run(()=>Promise.all([
                provider.list(), current?provider.get(current.id):Promise.resolve(null),
            ]),([rows,row])=>{
                setHistory(rows);
                if(row){setCurrent(row);setModel(row.model);setMessages(row.messages);setError('');setPhase('idle');}
            },()=>epoch===generation.current);
        }catch(e){if(epoch===generation.current)recordOperationFailure(e);}
    }
    async function unlock(code: string) {
        const epoch = generation.current;
        setError('');
        try {
            const r = await fetch('/api/chat/session', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Mosaic-Client': 'i02' }, body: JSON.stringify({ code }) });
            const v = await r.json();
            if (!r.ok || typeof v.session !== 'string')
                throw Error(v.error || 'unlock_rejected');
            if (epoch !== generation.current)
                return;
            capability.current = v.session;
            setUnlocked(true);
            const rows = await real.list();
            if (epoch === generation.current) {
                setHistory(rows);
                setError('');
                setPhase('idle');
            }
        }
        catch (e) {
            const reason = e instanceof Error ? e.message : 'unlock_rejected';
            if (!handleAuthorizationFailure(reason))
                setError('Private chat unlock could not be completed. Keep the owner test open and try unlocking private chat again.');
        }
    }
    function relock() { setWakeDiagnostics(null); stop(); generation.current++; revokeCapability(); setError(''); setPhase('idle'); }
    async function select(id: string) { if (lock.current || pendingAction)
        return; const epoch = ++generation.current; setBusy(true); try {
        const row = await provider.get(id);
        if (epoch !== generation.current)
            return;
        setCurrent(row);
        setModel(row.model);
        setMessages(row.messages);
        setError('');
        setPhase('idle');
    }
    catch (e) {
        if(epoch===generation.current)recordOperationFailure(e);
    }
    finally {
        if (epoch === generation.current)
            setBusy(false);
    } }
    function fresh() { if (lock.current || pendingAction)
        return; generation.current++; setCurrent(null); setMessages([]); setPhase('idle'); setError(''); }
    async function runShortcut(id:string,revision:number,name:string,source:'run'|'keyboard'='run'){
        if(demo||!desktop||!unlocked){shortcutFeedback('Unlock the native session to run a shortcut.');return;}
        if(lock.current||pendingAction){shortcutFeedback('Finish the active request or approval before running another shortcut.');return;}
        shortcutFeedback((source==='keyboard'?'Keyboard shortcut detected. Running ':'Running ')+name+'…');
        const epoch=++generation.current;lock.current=true;setBusy(true);setError('');setPhase('thinking');
        const controller=new AbortController();actionController.current=controller;
        try{
            const result=await desktopAction(capability.current,{op:'submit',text:'Run shortcut: '+name,conversation:current,model,shortcutId:id,shortcutRevision:revision,source},controller.signal);
            if(epoch!==generation.current)return;
            if(result.status==='approval_required'){shortcutFeedback('Approval needed for '+name+'.');setPendingAction(result);setPhase('approval');return;}
            if(result.status!=='completed')throw Error('desktop_action_protocol');
            shortcutFeedback(result.reply);
            window.dispatchEvent(new Event('mosaic-shortcut-run'));
            const canonical=await real.get(result.conversation_id);if(epoch!==generation.current)return;
            setCurrent(canonical);setMessages(canonical.messages);refreshHistoryInBackground(epoch,real);setPhase('idle');
        }catch(e){if(epoch===generation.current){setError(e instanceof Error&&e.message==='shortcut_changed'?'Shortcut changed or was disabled. Refresh the saved actions.':'Shortcut could not be verified. Review Chat and current permissions.');shortcutFeedback('Could not confirm '+name+'. Check current permissions and refresh shortcuts.');setPhase('error');}}
        finally{if(epoch===generation.current){lock.current=false;setBusy(false);}if(actionController.current===controller)actionController.current=null;}
    }
    async function decideAction(approved: boolean) {
        if (!pendingAction || lock.current || !capability.current) return;
        const item = pendingAction, epoch = ++generation.current;
        lock.current = true; setBusy(true); setError(''); setPhase('thinking');
        const controller = new AbortController(); actionController.current = controller;
        try {
            const result = await desktopAction(capability.current, { op: 'decision', ticket: item.ticket, approved }, controller.signal);
            if (epoch !== generation.current) return;
            if (result.status === 'approval_required') { setPendingAction(result); setPhase('approval'); return; }
            if (result.status !== 'completed') throw Error('desktop_action_protocol');
            setPendingAction(null);
            if(result.wake_trace){
                const trace=result.wake_trace;
                setWakeDiagnostics(previous=>previous?{...previous,trace,result:result.reply}:null);
                if(approved)window.dispatchEvent(new CustomEvent('mosaic-wake-action-result',{detail:result.reply}));
            }
            if(result.shortcut_outcome){
                shortcutFeedback(result.reply);
                window.dispatchEvent(new Event('mosaic-shortcut-run'));
            }
            setMessages(previous=>[...previous,{role:'assistant',content:result.reply}]);
            setDraft(null);
            const canonical = await real.get(result.conversation_id);
            if (epoch !== generation.current) return;
            setPendingAction(null); setCurrent(canonical); setMessages(canonical.messages);
            refreshHistoryInBackground(epoch,real); setDraft(null); setPhase('idle');
            window.dispatchEvent(new Event('mosaic-tasks-changed'));
        } catch (e) {
            if (epoch !== generation.current && !controller.signal.aborted) return;
            const code = e instanceof Error ? e.message : 'desktop_action_failed';
            if (code === 'action_expired'||code==='shortcut_changed') setPendingAction(null);
            shortcutFeedback(code==='action_expired'?'Approval expired. Request the action again.':code==='shortcut_changed'?'Shortcut changed before approval. Refresh its definition.':'Could not confirm the action. Check recent activity before retrying.');
            if (!handleAuthorizationFailure(code)) { setError(code==='shortcut_changed'?'The shortcut changed. No action was performed; review the saved definition.':code === 'action_expired' ? 'That approval expired. No action was performed. Your input is retained.' : 'The action could not be verified. Refresh history before trying again.'); setPhase('error'); }
        } finally { if (actionController.current === controller) actionController.current = null; if (epoch === generation.current) { lock.current = false; setBusy(false); } }
    }
    async function mutate(op: 'reset' | 'delete' | 'model', next?: string) {
        if (lock.current || pendingAction || !current)
            return;
        const epoch = ++generation.current;
        lock.current = true;
        setBusy(true);
        try {
            if (op === 'delete') {
                await provider.delete(current.id);
                if (epoch !== generation.current)
                    return;
                setCurrent(null);
                setMessages([]);
            }
            else {
                const row = op === 'reset' ? await provider.reset(current.id) : await provider.change(current.id, next!);
                if (epoch !== generation.current)
                    return;
                setCurrent(row);
                setMessages(row.messages);
                setModel(row.model);
                if(op==='model')savePreferredModel(row.model);
            }
            if (epoch === generation.current) {
                refreshHistoryInBackground(epoch,provider);
                setError('');
            }
        }
        catch (e) {
            if (epoch === generation.current)
                recordOperationFailure(e);
        }
        finally {
            if (epoch === generation.current) {
                lock.current = false;
                setBusy(false);
            }
        }
    }
    function refreshHistoryInBackground(epoch:number, source:ChatProvider) {
        void historyReads.current.run(()=>source.list(),setHistory,()=>epoch===generation.current).catch(()=>{});
    }
    async function send(text: string, voice?: { signal: AbortSignal; onComplete(answer: string): void;onReceipt?(answer:string):void;onSentence?:(sentence:SpeechSentence)=>Promise<void>;speech?:'stable'|'balanced';onTiming?:TimingSink;requestId?:string;source?:'voice'|'chat'|'wake' }, { actionOnly = false }: { actionOnly?: boolean } = {}): Promise<boolean> {
        const sendStarted=performance.now();let firstToken=false;
        lastSendError.current = '';
        if (dataMode !== demo || lock.current || pendingAction || !text.trim()) {
            lastSendError.current = 'generation_active';
            return false;
        }
        setDraft(text);
        if (!demo && !unlocked) {
            lastSendError.current = 'chat_locked';
            setError('Unlock private chat before sending.');
            return false;
        }
        if (!demo && !connection.snapshot?.health.ok) {
            lastSendError.current = 'disconnected';
            setPhase('disconnected');
            setError('Backend disconnected. Your input is preserved.');
            return false;
        }
        if (!model && !desktop) {
            lastSendError.current = 'model_unavailable';
            setError('Select a local model first.');
            return false;
        }
        if (desktop && !demo && text.length <= 400) {
            const epoch = ++generation.current, controller = new AbortController();
            actionController.current = controller; lock.current = true; setBusy(true); setError(''); setPhase('thinking');
            const abortVoiceAction = () => controller.abort();
            if (voice) { if (voice.signal.aborted) controller.abort(); else voice.signal.addEventListener('abort', abortVoiceAction, { once: true }); }
            try {
                const routingAt=performance.now();
                const action = await desktopAction(capability.current, { op: 'submit', text, conversation: current, model, source:voice?.source||'chat' }, controller.signal);
                voice?.onTiming?.('routing',performance.now()-routingAt);
                if (controller.signal.aborted || epoch !== generation.current) return false;
                if (voice?.source==='wake') {
                    const clarification='I did not match a local action. Try “check memory” or “check battery.”';
                    setWakeDiagnostics({raw:text,trace:action.wake_trace,
                        result:action.handled?(action.status==='completed'?action.reply:action.prompt):clarification});
                    if(!action.handled){
                        setPhase('idle');
                        voice.onReceipt?.(clarification);
                        return true;
                    }
                }
                if (action.handled) {
                    if (action.status === 'approval_required') {
                        setPendingAction(action); setMessages([...(current?.messages || []), { role: 'user', content: text }]); setPhase('approval');
                        lastSendError.current = 'action_approval_required';
                        return false;
                    }
                    // The action reply is already persisted. Let speech begin before the history read.
                    if(action.shortcut_outcome){
                        shortcutFeedback(action.reply);
                        window.dispatchEvent(new Event('mosaic-shortcut-run'));
                    }
                    voice?.onReceipt?.(action.reply);
                    setDraft(null);
                    setMessages([...(current?.messages || []), {role:'user',content:text}, {role:'assistant',content:action.reply}]);
                    let canonical:Conversation;
                    try { canonical = await real.get(action.conversation_id); }
                    catch {
                        if(epoch===generation.current){setPhase('idle');setError('Result received. Refresh history to reconnect this conversation.');}
                        return true;
                    }
                    if (epoch !== generation.current) return false;
                    setCurrent(canonical); setMessages(canonical.messages); refreshHistoryInBackground(epoch,real);
                    setPhase('idle');
                    return true;
                }
            } catch (e) {
                if (epoch === generation.current && !controller.signal.aborted) {
                    const code = e instanceof Error ? e.message : 'desktop_action_failed';
                    lastSendError.current = code;
                    if(voice?.source==='wake'){
                        const message = code==='chat_locked'||code==='unauthorized'?'Unlock the private desktop session and try again.':
                            code==='forbidden'?'Wake actions require the authenticated local desktop.':
                            'Wake command could not reach the local action service. Open Chat to check connection.';
                        setWakeDiagnostics({raw:text,result:message});
                    }
                    if (!handleAuthorizationFailure(code)) { setError('Desktop command routing is unavailable. Your input is retained.'); setPhase('error'); }
                }
                return false;
            } finally {
                if (voice) voice.signal.removeEventListener('abort', abortVoiceAction);
                if (actionController.current === controller) actionController.current = null;
                if (epoch === generation.current) { lock.current = false; setBusy(false); }
            }
        }
        if(voice?.source==='wake'){
            const message='Wake commands require an authenticated native session and a short local instruction.';
            setWakeDiagnostics({raw:text,result:message});
            setError(message);
            return false;
        }
        if (actionOnly) {
            setError('This action is not available in the current local session.');
            setPhase('error');
            return false;
        }
        voice?.onTiming?.('routing',performance.now()-sendStarted);
        if (!model) { lastSendError.current = 'model_unavailable'; setError('Select a local model first.'); return false; }
        lock.current = true;
        setBusy(true);
        setError('');
        setPhase('thinking');
        const epoch = ++generation.current, controller = new AbortController(), id = voice?.requestId ?? crypto.randomUUID();
        active.current = { controller, id, provider };
        const abortVoice = () => stop();
        if (voice) {
            if (voice.signal.aborted) abortVoice();
            else voice.signal.addEventListener('abort', abortVoice, { once:true });
        }
        let completedResponse:Message|undefined, turnId:string|undefined;
        let row = current, answer = '', timer: ReturnType<typeof setTimeout> | undefined, complete = false;
        const base: Message[] = [...(row?.messages || []), { role: 'user', content: text }];
        const flush = () => { if (epoch === generation.current && !controller.signal.aborted && answer)
            setMessages([...base, { role: 'assistant', content: answer }]); };
        try {
            if (!row) {
                row = await provider.create(model, controller.signal);
                if (epoch !== generation.current)
                    return false;
                setCurrent(row);
            }
            setMessages(base);
            for await (const event of provider.send(row.id, text, id, controller.signal,voice?.onSentence?voice.speech:undefined)) {
                if (epoch !== generation.current || controller.signal.aborted)
                    break;
                if (event.type === 'start') {turnId=event.turn_id;setPhase('thinking');}
                if(event.type==='timing')voice?.onTiming?.(event.stage,event.duration_ms,event.context);
                if(event.type==='queue'&&event.wait_ms!==undefined)voice?.onTiming?.('inference_queue',event.wait_ms);
                if (event.type === 'token') {
                    if(!firstToken){firstToken=true;voice?.onTiming?.('first_token',performance.now()-sendStarted);}
                    answer += event.text;
                    setPhase('responding');
                    if (!timer)
                        timer = setTimeout(() => { timer = undefined; flush(); }, 50);
                }
                if(event.type==='queue')setPhase(event.state==='waiting'?'queued':'thinking');
                if(event.type==='speech_segment'&&voice?.onSentence)await voice.onSentence(event);
                if (event.type === 'error')
                    throw Error(event.detail);
                if (event.type === 'done') { complete = true; completedResponse=event.completed_response; }
            }
            clearTimeout(timer);
            flush();
            if (epoch !== generation.current || controller.signal.aborted)
                return false;
            if (!complete)
                throw Error('incomplete_stream');
            const canonical = completedResponse ? {...row,messages:[...base,completedResponse]} : await provider.get(row.id,controller.signal);
            if (epoch !== generation.current)
                return false;
            setCurrent(canonical);
            setMessages(canonical.messages);
            refreshHistoryInBackground(epoch,provider);
            if (voice) {
                const final = canonical.messages.at(-1);
                if (!final || final.role !== 'assistant' || !final.content.trim()) throw Error('model_empty_response');
                completedVoiceTurn.current=turnId;
                voice.onComplete(final.content);
            }
            setPhase('idle');
            setDraft(null);
            return true;
        }
        catch (e) {
            if (epoch === generation.current && !controller.signal.aborted) {
                let reason = e instanceof Error ? e.message : 'backend_error';
                lastSendError.current = reason;
                if (row && !demo) {
                    try {
                        const canonical = await provider.get(row.id);
                        if (epoch === generation.current) {
                            setCurrent(canonical);
                            setMessages(canonical.messages);
                        }
                    } catch { /* Keep the draft for an explicit owner retry. */ }
                }
                if (reason === 'incomplete_stream') {
                    const authorization = await inspectAuthorization();
                    if (authorization === 'inactive')
                        reason = 'chat_locked';
                    else if (authorization === 'misconfigured')
                        reason = 'forbidden';
                    else if (authorization === 'disabled')
                        reason = 'chat_disabled';
                }
                if (!handleAuthorizationFailure(reason)) {
                    const emptyMessage = reason === 'backend_unavailable' ? 'Ollama is unavailable. Open Ollama and wait for the local models to reconnect.' :
                        reason === 'model_output_limit_no_content' ? 'The model reached its output limit before producing a visible answer.' :
                        reason === 'model_reasoning_only' ? 'The model finished reasoning without a visible answer.' :
                        reason === 'model_empty_response' ? 'The model returned no visible answer.' :
                        reason === 'model_repetitive_response' ? 'Generation stopped after the model repeated the same sentence.' : '';
                    setError(emptyMessage ? `${emptyMessage} Your input is retained. Refresh history before an explicit retry.` : reason + ' · Input retained. Refresh history before an explicit retry.');
                    setPhase(reason.startsWith('resource_') || reason === 'i02_resource_policy_required' ? 'deferred' : reason.includes('unavailable') ? 'disconnected' : 'error');
                }
            }
            return false;
        }
        finally {
            if (voice) voice.signal.removeEventListener('abort', abortVoice);
            clearTimeout(timer);
            if (epoch === generation.current) {
                lock.current = false;
                active.current = null;
                setBusy(false);
            }
        }
    }
    async function sendForVoice(text: string, signal: AbortSignal,onSentence?: (sentence:SpeechSentence)=>Promise<void>,speech:'stable'|'balanced'='stable',onTiming?:TimingSink,requestId?:string,source:'voice'|'chat'|'wake'='voice'): Promise<string> {
        let answer = '';
        const receipt = Promise.withResolvers<string>();
        const completion = send(text, { signal, onSentence,speech,onTiming,requestId,source,
            onReceipt: value => { answer=value; receipt.resolve(value); },
            onComplete: value => { answer = value; } });
        // Only the persisted deterministic reply can win this race. Keep the
        // conversation lock through readback, even if speech has already begun.
        const sent = await Promise.race([completion,receipt.promise.then(()=>true)]);
        if (signal.aborted) throw Error('cancelled');
        if (!sent) {
            const reason = lastSendError.current;
            if (reason.startsWith('resource_') || reason === 'i02_resource_policy_required') throw new VoiceDeferredError();
            if (reason === 'disconnected' || reason.includes('unavailable')) throw new VoiceDisconnectedError();
            throw Error(reason || 'voice_chat_incomplete');
        }
        return answer;
    }
    function voiceGrant(): string { return !demo && unlocked ? capability.current : ''; }
    function clearDraft() { setDraft(null); }
    return { demo, desktop, assessed, enabled, unlocked, history: dataMode === demo ? history : [], current: dataMode === demo ? current : null, messages: dataMode === demo ? messages : [], phase: dataMode === demo ? phase : 'idle' as Phase, error: dataMode === demo ? error : '', draft: dataMode === demo ? draft : null, model: dataMode === demo ? model : '', busy: dataMode === demo && busy, pendingAction: dataMode === demo ? pendingAction : null, decideAction,runShortcut, generating: dataMode === demo && busy && (phase === 'queued' || phase === 'thinking' || phase === 'responding'), chooseModel, setModel, clearDraft, wakeDiagnostics,clearWakeDiagnostics:()=>setWakeDiagnostics(null), stop, refresh, unlock, relock, select, fresh, mutate, send, sendForVoice, voiceGrant, completedTurnId:()=>completedVoiceTurn.current };
}
export type ChatState = ReturnType<typeof useController>;
const Context = createContext<ChatState | null>(null);
export function ChatBoundary({ children }: {
    children: ReactNode;
}) { const value = useController(); return <Context.Provider value={value}>{children}</Context.Provider>; }
export function useChat() { const v = useContext(Context); if (!v)
    throw Error('ChatBoundary required'); return v; }
