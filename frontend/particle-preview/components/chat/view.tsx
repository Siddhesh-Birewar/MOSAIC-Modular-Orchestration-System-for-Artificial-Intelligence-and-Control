'use client';
import { memo, useEffect, useState, type ReactNode } from 'react';
import { Sparkles, Plus } from 'lucide-react';
import { useChat } from './state';
import { useConnection } from '@/components/integration/connection';
import { ResourceAssessmentNotice, ResourceDeferredNotice } from './resource-deferred-notice';
export function safeLink(url: string): string | undefined { try {
    const u = new URL(url);
    return ['http:', 'https:'].includes(u.protocol) ? u.href : undefined;
}
catch {
    return undefined;
} }
function inline(text: string): ReactNode[] {
    if (text.length > 4096)
        return [text];
    return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^\s)]+\))/g).map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**'))
            return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('`') && part.endsWith('`'))
            return <code key={i}>{part.slice(1, -1)}</code>;
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (m) {
            const href = safeLink(m[2]);
            return href ? <a key={i} href={href} target="_blank" rel="noopener noreferrer">{m[1]}</a> : part;
        }
        return part;
    });
}
export const SafeMarkdown = memo(function SafeMarkdown({ text }: {
    text: string;
}) { const blocks = text.split(/(```[\s\S]*?```)/g); return <>{blocks.map((block, i) => block.startsWith('```') ? <pre key={i}><code>{block.slice(3, -3).replace(/^[^\n]*\n/, '')}</code></pre> : block.split('\n').map((line, j) => line.startsWith('### ') ? <h3 key={`${i}-${j}`}>{inline(line.slice(4))}</h3> : line.startsWith('## ') ? <h2 key={`${i}-${j}`}>{inline(line.slice(3))}</h2> : line.startsWith('# ') ? <h2 key={`${i}-${j}`}>{inline(line.slice(2))}</h2> : <p key={`${i}-${j}`}>{inline(line)}</p>))}</>; });
export function RealChatScreen() {
    const chat = useChat(), connection = useConnection(), [code, setCode] = useState(''), [confirm, setConfirm] = useState<'reset' | 'delete' | null>(null);
    useEffect(() => setConfirm(null), [chat.demo, chat.current?.id]);
    const ready = chat.demo || chat.unlocked, models = chat.demo ? [{ name: 'demo-local' }] : connection.snapshot?.models.ok ? connection.snapshot.models.data : [];
    return <div className="screen-content chat-content"><div className="chat-heading"><div><div className="eyebrow"><span className="eyebrow-line"/>CONVERSATION / {chat.demo ? 'DEMO' : 'LOCAL'}</div><h1>Let’s think together<span>.</span></h1><p>{chat.demo ? 'Synthetic history · separate from real conversations.' : 'Private text conversations · voice and tools are off.'}</p></div><button className="icon-button" aria-label="Start a new conversation" onClick={chat.fresh} disabled={chat.busy}><Plus /></button></div>
 {!chat.demo && !chat.unlocked && <form className="feature-toolbar" onSubmit={e => { e.preventDefault(); const value = code; setCode(''); void chat.unlock(value); }}><label className="feature-field">{chat.enabled ? 'Owner chat unlock' : 'Private chat disabled · provision a server-side owner unlock first'}<input aria-label="Owner chat unlock" type="password" value={code} autoComplete="off" onChange={e => setCode(e.target.value)} disabled={!chat.enabled}/></label><button className="feature-button" type="submit" disabled={!chat.enabled || !code}>Unlock private chat</button></form>}
 {ready && <><div className="feature-toolbar"><label className="feature-field">Local model<select aria-label="Chat model" value={chat.model} disabled={chat.busy} onChange={e => chat.current ? void chat.mutate('model', e.target.value) : chat.setModel(e.target.value)}><option value="">Select a model</option>{models.map(m => <option key={m.name} value={m.name}>{m.name}</option>)}</select></label><label className="feature-field">Recent conversations<select aria-label="Conversation history" value={chat.current?.id || ''} disabled={chat.busy} onChange={e => e.target.value ? void chat.select(e.target.value) : chat.fresh()}><option value="">New conversation</option>{chat.history.map(c => <option key={c.id} value={c.id}>{c.model} · {c.created_at.slice(0, 19)}</option>)}</select></label><button className="feature-button" onClick={() => void chat.refresh()} disabled={chat.busy}>Refresh history</button></div><div className="feature-actions"><button className="feature-button" onClick={() => setConfirm('reset')} disabled={chat.busy || !chat.current}>Reset conversation</button><button className="feature-button" onClick={() => setConfirm('delete')} disabled={chat.busy || !chat.current}>Delete conversation</button><button className="feature-button" disabled title="No backend rename API">Rename unavailable</button><button className="feature-button" disabled title="No backend archive API">Archive unavailable</button><span className="feature-muted">Reasoning: default · additional text preferences unavailable</span>{!chat.demo && <button className="feature-button" onClick={chat.relock}>Lock private chat</button>}</div></>}
 {ready && !chat.demo && chat.model && <ResourceAssessmentNotice model={chat.model}/>}
 {confirm && <div className="feature-notice" role="alert">{confirm === 'delete' ? 'Delete this conversation and its stored history?' : 'Clear the stored messages in this conversation?'}<button className="feature-button" onClick={() => { void chat.mutate(confirm); setConfirm(null); }}>Confirm {confirm}</button><button className="feature-button" onClick={() => setConfirm(null)}>Keep conversation</button></div>}
 <section className="conversation-panel" aria-label="Conversation with MOSAIC"><div className="conversation-header"><div className="conversation-avatar"><Sparkles /></div><div><strong>MOSAIC</strong><small>{chat.demo ? 'Explicit demo' : chat.current?.model || 'Select a model'} · {chat.phase}</small></div>{chat.generating && <button className="feature-button" onClick={chat.stop} aria-label="Stop generation">Stop generation</button>}</div><div className="message-list" aria-live="polite">{chat.messages.length === 0 ? <p className="empty-chat">Start with a question or open an existing conversation.</p> : chat.messages.map((m, i) => <div className={`message-row ${m.role === 'user' ? 'message-from-user' : ''}`} key={`${chat.current?.id || 'new'}-${i}`}>{m.role === 'assistant' && <div className="message-avatar"><Sparkles /></div>}<div className="message-body"><span className="message-author">{m.role === 'user' ? 'YOU' : 'MOSAIC'}</span><SafeMarkdown text={m.content}/></div></div>)}</div>{chat.phase === 'deferred' && chat.error.startsWith('resource_') ? <ResourceDeferredNotice error={chat.error} model={chat.model}/> : <div className={`conversation-footnote${chat.error ? ' conversation-error' : ''}`} role={chat.error ? 'alert' : 'status'}>{chat.error || `${chat.demo ? 'Demo only' : 'Backend conversation history'} · ${chat.phase} · Latest 50 conversations`}</div>}</section></div>;
}
