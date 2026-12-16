import type { Conversation } from './wire';

/** Scheduling hint only. All authorization and execution stay in the backend. */
export function mayRouteDesktopAction(text:string):boolean {
  const value=text.trim().replace(/[.?!]+$/,'').trim().toLowerCase();
  return /^(?:open|play|pause|resume|skip|next|previous|launch|run|delete|change settings|search|find)\b/.test(value)
    || ['battery','battery status','what is my battery level','how much battery do i have','am i charging',
      'system information','macos version','cpu usage','memory usage','available memory','disk space',
      'keep display awake','stop keeping display awake','keep awake status','system uptime',"what's playing",'what is playing'].includes(value);
}

export type DesktopActionReply =
  | { handled: false; status: 'not_handled' }
  | { handled: true; status: 'completed'; conversation_id: string; reply: string }
  | { handled: true; status: 'approval_required'; conversation_id: string; ticket: string; prompt: string };

export type PendingDesktopAction = Extract<DesktopActionReply, { status: 'approval_required' }>;

export async function desktopAction(session: string, payload: { op: 'submit'; text: string; conversation?: Conversation | null; model?: string;shortcutId?:string;shortcutRevision?:number } | { op: 'decision'; ticket: string; approved: boolean }, signal?: AbortSignal): Promise<DesktopActionReply> {
  const body = payload.op === 'submit'
    ? { op: 'submit', requestId: crypto.randomUUID(), text: payload.text, conversationId: payload.conversation?.id || null, model: payload.model || null,...(payload.shortcutId?{shortcutId:payload.shortcutId,shortcutRevision:payload.shortcutRevision}:{}) }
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
