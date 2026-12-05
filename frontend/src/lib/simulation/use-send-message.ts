'use client';

import { createId, useSimulation } from './store';

/** Sends a synthetic prompt to the active conversation, creating one when none exists. */
export function useSendMessage() {
  const { state, dispatch } = useSimulation();

  return function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || state.stream) return;

    const hasActive = state.conversations.some((c) => c.id === state.activeConversationId);
    const conversationId = hasActive ? state.activeConversationId : createId('conv');
    if (!hasActive) dispatch({ type: 'createConversation', id: conversationId });

    dispatch({
      type: 'sendMessage',
      conversationId,
      userMessageId: createId('msg'),
      assistantMessageId: createId('msg'),
      text: trimmed,
    });
    dispatch({ type: 'navigate', view: 'chat' });
  };
}
