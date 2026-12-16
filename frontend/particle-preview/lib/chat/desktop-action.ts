import type { Conversation } from './wire';

let shortcuts = new Set<string>();
export function setShortcutTriggers(values:string[]){shortcuts=new Set(values);}
export function matchesShortcut(text:string){
  return shortcuts.has(normalized(text).replace(/,? please$/,'').trim());
}
function normalized(text:string){
  return text.replaceAll('’',"'").trim().replace(/\s+/g,' ').replace(/^(?:hey )?mosaic[, :]+/i,'').replace(/^(?:(?:could|would|can) you )?(?:please )?/i,'').replace(/[.?!]+$/,'').trim().toLowerCase();
}
/** Scheduling hint only. All authorization and execution stay in the backend. */
export function mayRouteDesktopAction(text:string):boolean {
  const value=normalized(text).replace(/,? please$/,'').trim();
  if(matchesShortcut(text))return true;
  return /^(?:music status|(?:set )?(?:apple )?music volume|bring up|caffeinate|stop caffein|caffeination|keep |how much (?:ram|battery|memory|disk|storage)|what(?:'s| is) (?:my battery|the time|today)|what (?:time|day|track|song)|today's date|current time|date and time|available ram|free ram|free storage|battery|show my|daily briefing|what are my pending tasks|what\x27s due today|remind me|add .+ to my tasks|mark .+ complete|what do i need to do)/.test(value)
    || /^(?:open|play|pause|resume|skip|next|previous|launch|run|delete|change settings|search|find)\b/.test(value)
    || ['battery','battery status','what is my battery level','how much battery do i have','am i charging',
      'system information','macos version','cpu usage','memory usage','available memory','disk space',
      'keep display awake','stop keeping display awake','keep awake status','system uptime',"what's playing",'what is playing'].includes(value);
}

export type WakeActionTrace = {
  normalized:string;action:string|null;authorization:string;outcome:string;duration_ms:number;llm_used:false;
};
export type DesktopActionReply = (
  | { handled: false; status: 'not_handled' }
  | { handled: true; status: 'completed'; conversation_id: string; reply: string; shortcut_outcome?: string }
  | { handled: true; status: 'approval_required'; conversation_id: string; ticket: string; prompt: string }) & {wake_trace?:WakeActionTrace};

export type PendingDesktopAction = Extract<DesktopActionReply, { status: 'approval_required' }>;

export async function desktopAction(session: string, payload: { op: 'submit'; text: string; conversation?: Conversation | null; model?: string;shortcutId?:string;shortcutRevision?:number;source?:'keyboard'|'run'|'chat'|'voice'|'wake' } | { op: 'decision'; ticket: string; approved: boolean }, signal?: AbortSignal): Promise<DesktopActionReply> {
  const body = payload.op === 'submit'
    ? { op: 'submit', requestId: crypto.randomUUID(), text: payload.text, conversationId: payload.conversation?.id || null, model: payload.model || null,...(payload.source ? {source:payload.source} : {}),...(payload.shortcutId?{shortcutId:payload.shortcutId,shortcutRevision:payload.shortcutRevision}:{}) }
    : { op: 'decision', requestId: crypto.randomUUID(), ticket: payload.ticket, approved: payload.approved };
  const response = await fetch('/api/desktop/action', {
    method: 'POST', credentials: 'same-origin', signal,
    headers: { 'Content-Type': 'application/json', 'X-Mosaic-Client': 'i02', 'X-Mosaic-Session': session },
    body: JSON.stringify(body),
  });
  const value = await response.json();
  if (!response.ok) throw Error(typeof value.error === 'string' ? value.error : 'desktop_action_failed');
  if (value?.handled === false && value.status === 'not_handled') return value;
  if (value?.handled === true && typeof value.conversation_id === 'string') {
    if (value.status === 'completed' && typeof value.reply === 'string') return value;
    if (value.status === 'approval_required' && typeof value.ticket === 'string' && typeof value.prompt === 'string') return value;
  }
  throw Error('desktop_action_protocol');
}
