import type { KeyboardEvent } from 'react';

/** Enter submits, but not while an IME is confirming composition text (CJK input, Safari keyCode 229). */
export function isEnterToSubmit(event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>): boolean {
  return (
    event.key === 'Enter' &&
    !event.shiftKey &&
    !event.nativeEvent.isComposing &&
    event.keyCode !== 229
  );
}
