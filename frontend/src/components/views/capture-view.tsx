'use client';

import { useState } from 'react';
import { Check, Mic, Pause, Play, Square, X } from 'lucide-react';
import { createId, useSimulation } from '@/lib/simulation/store';
import { Button } from '@/components/ui/button';
import { EmptyState, PageHeader, Panel, Pill, PreviewNotice } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function CaptureView() {
  const { state, dispatch } = useSimulation();
  const { capture, captureSessions } = state;
  const [title, setTitle] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = captureSessions.find((s) => s.id === selectedId) ?? captureSessions[0] ?? null;
  const isActive = capture.status !== 'idle';

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Capture"
        description="Record a session. Audio is transcribed locally in the real product; this preview uses synthetic transcripts."
      />

      <div className="grid gap-4 p-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col gap-4">
          <Panel title="Recorder">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-3xl tabular-nums text-foreground" aria-live="off">
                  {formatClock(capture.elapsedSeconds)}
                </p>
                <Pill tone={capture.status === 'recording' ? 'accent' : 'neutral'}>
                  {capture.status === 'idle' ? 'Ready' : capture.status === 'recording' ? 'Recording' : 'Paused'}
                </Pill>
              </div>
              <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                <span>
                  Captured {formatClock(capture.capturedSeconds)} of a {formatClock(capture.limitSeconds)} limit
                </span>
                <progress
                  className="h-1.5 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-accent"
                  max={capture.limitSeconds}
                  value={capture.capturedSeconds}
                  aria-label="Captured time against the session limit"
                />
              </div>

              {isActive ? null : (
                <div className="flex flex-col gap-2">
                  <label htmlFor="capture-title" className="text-xs text-muted-foreground">
                    Session title
                  </label>
                  <input
                    id="capture-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Weekly planning"
                    className="h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {capture.status === 'idle' ? (
                  <Button variant="primary" onClick={() => dispatch({ type: 'captureStart', title: title || 'Untitled capture' })}>
                    <Mic size={14} aria-hidden="true" />
                    Start capture
                  </Button>
                ) : null}
                {capture.status === 'recording' ? (
                  <Button onClick={() => dispatch({ type: 'capturePause' })}>
                    <Pause size={14} aria-hidden="true" />
                    Pause
                  </Button>
                ) : null}
                {capture.status === 'paused' ? (
                  <Button onClick={() => dispatch({ type: 'captureResume' })}>
                    <Play size={14} aria-hidden="true" />
                    Resume
                  </Button>
                ) : null}
                {isActive ? (
                  <>
                    <Button variant="primary" onClick={() => { dispatch({ type: 'captureStop', sessionId: createId('session') }); setTitle(''); }}>
                      <Square size={14} aria-hidden="true" />
                      Stop and save
                    </Button>
                    <Button variant="danger" onClick={() => dispatch({ type: 'captureCancel' })}>
                      <X size={14} aria-hidden="true" />
                      Cancel
                    </Button>
                  </>
                ) : null}
              </div>
              <PreviewNotice>Elapsed time keeps running while paused; only recorded seconds count toward the limit.</PreviewNotice>
            </div>
          </Panel>

          <Panel title="Sessions" description="Approve a session before its notes are kept">
            {captureSessions.length === 0 ? (
              <EmptyState title="No sessions yet" description="Stopped captures appear here." />
            ) : (
              <ul className="flex flex-col gap-1">
                {captureSessions.map((session) => (
                  <li key={session.id}>
                    <button
                      type="button"
                      aria-current={selected?.id === session.id ? 'true' : undefined}
                      onClick={() => setSelectedId(session.id)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-sm',
                        selected?.id === session.id ? 'bg-elevated text-foreground' : 'text-muted-foreground hover:bg-elevated hover:text-foreground',
                      )}
                    >
                      <span className="truncate">{session.title}</span>
                      <Pill tone={session.approved ? 'success' : 'neutral'}>{session.approved ? 'Approved' : 'Awaiting approval'}</Pill>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {selected ? <SessionDetail key={selected.id} sessionId={selected.id} /> : null}
      </div>
    </div>
  );
}

function SessionDetail({ sessionId }: { sessionId: string }) {
  const { state, dispatch } = useSimulation();
  const session = state.captureSessions.find((s) => s.id === sessionId);
  if (!session) return null;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Panel
        title={session.title}
        description={`${session.date} · ${session.chunksTranscribed} of ${session.chunksTotal} chunks transcribed`}
        actions={
          session.approved ? (
            <Pill tone="success">
              <Check size={12} aria-hidden="true" />
              Approved
            </Pill>
          ) : (
            <Button size="sm" variant="primary" onClick={() => dispatch({ type: 'captureApprove', sessionId: session.id })}>
              Approve notes
            </Button>
          )
        }
      >
        <div className="flex flex-col gap-3 text-sm">
          <p className="text-muted-foreground">
            Grammar pass: <span className="text-foreground">{session.grammarStatus === 'deferred' ? 'deferred until resources are available' : 'complete'}</span>
          </p>
          <div className="whitespace-pre-wrap rounded-md border border-border bg-background p-3 text-sm leading-relaxed text-foreground">
            {session.notesMarkdown}
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <TranscriptPanel title="Raw transcript" segments={session.raw} />
        <TranscriptPanel title="Cleaned transcript" segments={session.cleaned} />
      </div>

      <Panel title="Checkpoints and revisions">
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          {session.checkpoints.map((checkpoint) => (
            <li key={`${checkpoint.time}-${checkpoint.label}`}>
              <span className="font-mono text-xs text-foreground">{checkpoint.time}</span> {checkpoint.label}
            </li>
          ))}
          {session.revisions.map((revision) => (
            <li key={`${revision.at}-${revision.summary}`}>
              {revision.at}: {revision.summary}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function TranscriptPanel({ title, segments }: { title: string; segments: Array<{ id: string; time: string; text: string; uncertainWords: string[]; flags: string[] }> }) {
  return (
    <Panel title={title}>
      <ol className="flex flex-col gap-2 text-sm">
        {segments.map((segment) => (
          <li key={segment.id} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono">{segment.time}</span>
              {segment.flags.map((flag) => (
                <Pill key={flag} tone="warning">
                  {flag}
                </Pill>
              ))}
            </div>
            <p className="text-foreground">{segment.text}</p>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
