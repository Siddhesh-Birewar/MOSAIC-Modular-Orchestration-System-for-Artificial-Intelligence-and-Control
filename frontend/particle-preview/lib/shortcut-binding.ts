export const shortcutFeedbackEvent = 'mosaic-shortcut-feedback';

export function shortcutFeedback(message: string) {
  window.dispatchEvent(new CustomEvent(shortcutFeedbackEvent, {detail: message}));
}

export function keyboardBinding(event: Pick<KeyboardEvent, 'code'|'ctrlKey'|'altKey'|'metaKey'|'shiftKey'>): string | null {
  if (!event.ctrlKey || !event.altKey || event.metaKey || event.shiftKey || !/^Key[A-Z]$/.test(event.code)) return null;
  return 'Control+Alt+' + event.code;
}

export function bindingLabel(binding?: string | null) {
  return binding ? 'Control + Option + ' + binding.slice(-1) : 'No keyboard binding';
}

export function shortcutMatches(event: KeyboardEvent, binding: string | null): boolean {
  const target = event.target;
  if (event.defaultPrevented || event.repeat || event.isComposing) return false;
  if (typeof HTMLElement !== 'undefined' && target instanceof HTMLElement &&
      (target.isContentEditable || target.closest('input,textarea,select,[contenteditable],[data-shortcut-capture]'))) return false;
  return binding !== null && binding === keyboardBinding(event);
}
