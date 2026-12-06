import type { Message } from './wire.ts';

export type ChatStatus = { title: string; message: string; code: string };

/** Hide empty assistant rows while preserving every canonical user message. */
export function visibleMessages(messages: Message[]): Message[] {
  return messages.filter(message => message.role !== 'assistant' || message.content.trim().length > 0);
}

/** Convert safe backend categories into readable status text without inventing telemetry. */
export function chatStatusCopy(error: string, phase: string): ChatStatus {
  if (/unlock private chat (again|before)/i.test(error) || error.startsWith('Unlock was rejected')) {
    return { title: 'Unlock private chat again', message: error, code: '' };
  }
  if (error.startsWith('Private chat is disabled') || error.startsWith('Private chat status is unavailable')) {
    return { title: 'Private chat unavailable', message: error, code: '' };
  }
  if (/^The model (reached its output limit|finished reasoning|returned no visible answer)/.test(error)) {
    return { title: 'No visible answer', message: error, code: '' };
  }
  if (error.startsWith('resource_memory_budget') || error === 'i02_resource_policy_required') {
    return { title: 'Not enough memory available', message: 'MOSAIC paused this request to keep your Mac responsive. Free up some memory or choose another compatible local model.', code: error.split(' · ')[0] };
  }
  if (error.startsWith('resource_')) {
    return { title: 'Request paused by resource safeguards', message: 'MOSAIC did not start or retry inference. Check local resources, then choose whether to retry.', code: error.split(' · ')[0] };
  }
  if (phase === 'disconnected') return { title: 'Backend disconnected', message: 'Your message is saved as a recoverable draft. Check the local connection before retrying.', code: error.split(' · ')[0] };
  if (phase === 'cancelled') return { title: 'Generation stopped', message: 'Refresh conversation history to confirm whether the backend completed the turn.', code: error.split(' · ')[0] };
  if (error) return { title: 'This turn did not complete', message: 'Your message is saved as a recoverable draft. Refresh history before choosing to retry.', code: error.split(' · ')[0] };
  return { title: '', message: '', code: '' };
}
