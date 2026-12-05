'use client';

import { useState, type FormEvent } from 'react';
import { Archive, Pin, Pencil, RotateCcw, Square, Trash2 } from 'lucide-react';
import { isEnterToSubmit } from '@/lib/keyboard';
import { createId, useSimulation } from '@/lib/simulation/store';
import { useSendMessage } from '@/lib/simulation/use-send-message';
import type { ChatMessage, Conversation } from '@/lib/simulation/types';
import { Button } from '@/components/ui/button';
import { EmptyState, PageHeader, Pill, PreviewNotice } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';

export function ChatView() {
  const { state, dispatch } = useSimulation();
  const sendMessage = useSendMessage();
  const [draft, setDraft] = useState('');
  const visibleConversations = state.conversations.filter((c) => !c.archived);
  const conversation = state.conversations.find((c) => c.id === state.activeConversationId);
  const streaming = state.stream !== null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || streaming) return;
    sendMessage(draft);
    setDraft('');
  }

  return (
    <div className="flex h-full min-h-0">
      <section aria-label="Conversations" className="flex w-64 shrink-0 flex-col gap-3 border-r border-border p-3">
        <Button
          variant="primary"
          size="sm"
          onClick={() => dispatch({ type: 'createConversation', id: createId('conv') })}
        >
          New conversation
        </Button>
        <ul className="flex flex-col gap-0.5 overflow-y-auto">
          {visibleConversations.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={item.id === state.activeConversationId ? 'true' : undefined}
                onClick={() => dispatch({ type: 'selectConversation', id: item.id })}
                className={cn(
                  'flex w-full items-center gap-2 truncate rounded-md px-2 py-1.5 text-left text-sm',
                  item.id === state.activeConversationId
                    ? 'bg-elevated text-foreground'
                    : 'text-muted-foreground hover:bg-elevated hover:text-foreground',
                )}
              >
                {item.pinned ? <Pin size={12} aria-label="Pinned" className="shrink-0" /> : null}
                <span className="truncate">{item.title}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex min-w-0 flex-1 flex-col">
        <PageHeader
          title={conversation?.title ?? 'Chat'}
          description="Replies are simulated. No model is called and nothing leaves this browser."
          actions={conversation ? <ConversationActions conversation={conversation} /> : null}
        />

        <div role="log" aria-label="Transcript" aria-live="polite" className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-4">
          {conversation && conversation.messages.length > 0 ? (
            conversation.messages.map((message) => (
              <MessageRow
                key={message.id}
                message={message}
                conversation={conversation}
                isLastAssistant={isLastAssistant(conversation, message)}
                streaming={streaming}
              />
            ))
          ) : (
            <EmptyState title="No messages yet" description="Ask something below. Replies are simulated in this preview." />
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-border p-4">
          <label htmlFor="chat-composer" className="sr-only">
            Message
          </label>
          <textarea
            id="chat-composer"
            rows={2}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (isEnterToSubmit(event)) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Message MOSAIC (Enter to send, Shift Enter for a new line)"
            className="min-h-12 flex-1 resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
          />
          {streaming ? (
            <Button onClick={() => dispatch({ type: 'stopGeneration' })}>
              <Square size={14} aria-hidden="true" />
              Stop
            </Button>
          ) : (
            <Button type="submit" variant="primary" disabled={!draft.trim()}>
              Send
            </Button>
          )}
        </form>
      </div>
    </div>
  );
}

function isLastAssistant(conversation: Conversation, message: ChatMessage): boolean {
  const assistants = conversation.messages.filter((m) => m.role === 'assistant');
  return assistants[assistants.length - 1]?.id === message.id;
}

function ConversationActions({ conversation }: { conversation: Conversation }) {
  const { dispatch } = useSimulation();
  return (
    <>
      <Button size="sm" aria-label={conversation.pinned ? 'Unpin conversation' : 'Pin conversation'} onClick={() => dispatch({ type: 'togglePinned', id: conversation.id })}>
        <Pin size={14} aria-hidden="true" />
        {conversation.pinned ? 'Unpin' : 'Pin'}
      </Button>
      <Button size="sm" onClick={() => dispatch({ type: 'toggleArchived', id: conversation.id })}>
        <Archive size={14} aria-hidden="true" />
        Archive
      </Button>
      <Button size="sm" variant="danger" onClick={() => dispatch({ type: 'deleteConversation', id: conversation.id })}>
        <Trash2 size={14} aria-hidden="true" />
        Delete
      </Button>
    </>
  );
}

function MessageRow({
  message,
  conversation,
  isLastAssistant,
  streaming,
}: {
  message: ChatMessage;
  conversation: Conversation;
  isLastAssistant: boolean;
  streaming: boolean;
}) {
  const { dispatch } = useSimulation();
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);
  const isUser = message.role === 'user';

  function saveEdit() {
    if (!editText.trim() || streaming) return;
    dispatch({
      type: 'editUserMessage',
      conversationId: conversation.id,
      messageId: message.id,
      text: editText,
      assistantMessageId: createId('msg'),
    });
    setEditing(false);
  }

  return (
    <article className={cn('flex max-w-3xl flex-col gap-1.5', isUser ? 'self-end items-end' : 'self-start items-start')}>
      <header className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>{isUser ? 'You' : 'MOSAIC'}</span>
        {message.status === 'streaming' ? <Pill tone="accent">Streaming</Pill> : null}
        {message.status === 'cancelled' ? <Pill>Stopped</Pill> : null}
        {message.status === 'error' ? <Pill tone="danger">Failed</Pill> : null}
      </header>

      {editing ? (
        <div className="flex w-full flex-col gap-2">
          <label htmlFor={`edit-${message.id}`} className="sr-only">
            Edit message
          </label>
          <textarea
            id={`edit-${message.id}`}
            rows={3}
            value={editText}
            onChange={(event) => setEditText(event.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground"
          />
          <div className="flex gap-2">
            <Button size="sm" variant="primary" onClick={saveEdit} disabled={!editText.trim()}>
              Save and regenerate
            </Button>
            <Button size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            'rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
            isUser ? 'border-border bg-elevated text-foreground' : 'border-border bg-surface text-foreground',
          )}
        >
          {message.content || (message.status === 'streaming' ? '…' : '')}
        </div>
      )}

      {!editing && isUser && !streaming ? (
        <Button size="sm" variant="ghost" onClick={() => { setEditText(message.content); setEditing(true); }}>
          <Pencil size={12} aria-hidden="true" />
          Edit
        </Button>
      ) : null}

      {!isUser && isLastAssistant && message.status !== 'streaming' && !streaming ? (
        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'regenerate', conversationId: conversation.id, assistantMessageId: message.id })}>
          <RotateCcw size={12} aria-hidden="true" />
          Regenerate
        </Button>
      ) : null}

      {message.status === 'error' ? (
        <PreviewNotice>The simulated reply failed. Regenerate to replay the preview.</PreviewNotice>
      ) : null}
    </article>
  );
}
