'use client';

import type { OrbEngineStats } from '@/lib/orb/orb-engine';
import { useSimulation } from '@/lib/simulation/store';
import type { Settings } from '@/lib/simulation/types';
import { Button } from '@/components/ui/button';
import { EmptyState, PageHeader, Panel, Pill } from '@/components/ui/primitives';

const AUDIO_RETENTION_LABELS: Record<Settings['audioRetention'], string> = {
  'delete-after-transcription': 'Delete after transcription',
  'keep-7-days': 'Keep for 7 days',
  'keep-until-deleted': 'Keep until I delete it',
};

export function SettingsView({ orbStats }: { orbStats: OrbEngineStats | null }) {
  const { state, dispatch } = useSimulation();
  const { settings } = state;
  const update = (patch: Partial<Settings>) => dispatch({ type: 'updateSettings', patch });

  return (
    <div className="flex flex-col">
      <PageHeader title="Settings" description="Preferences for this preview. Nothing is sent to a server." />
      <div className="grid gap-4 p-6 md:grid-cols-2">
        <Panel title="Appearance">
          <label className="flex flex-col gap-1.5 text-sm text-foreground">
            Theme
            <select
              value={settings.theme}
              onChange={(event) => update({ theme: event.target.value as Settings['theme'] })}
              className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground"
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="system">Match system</option>
            </select>
          </label>
        </Panel>

        <Panel title="Replies">
          <fieldset className="flex flex-col gap-2 text-sm">
            <legend className="mb-2 text-foreground">Response detail</legend>
            <label className="flex items-center gap-2 text-foreground">
              <input type="radio" name="response-detail" checked={settings.responseDetail === 'quick'} onChange={() => update({ responseDetail: 'quick' })} className="accent-accent" />
              Quick answers
            </label>
            <label className="flex items-center gap-2 text-foreground">
              <input type="radio" name="response-detail" checked={settings.responseDetail === 'detailed'} onChange={() => update({ responseDetail: 'detailed' })} className="accent-accent" />
              Detailed answers
            </label>
          </fieldset>
        </Panel>

        <Panel title="Memory and audio">
          <div className="flex flex-col gap-4 text-sm">
            <label className="flex items-center justify-between gap-3 text-foreground">
              Use memory in replies
              <input type="checkbox" checked={settings.memoryEnabled} onChange={(event) => update({ memoryEnabled: event.target.checked })} className="size-4 accent-accent" />
            </label>
            <label className="flex flex-col gap-1.5 text-foreground">
              Audio retention
              <select
                value={settings.audioRetention}
                onChange={(event) => update({ audioRetention: event.target.value as Settings['audioRetention'] })}
                className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground"
              >
                {(Object.keys(AUDIO_RETENTION_LABELS) as Settings['audioRetention'][]).map((value) => (
                  <option key={value} value={value}>
                    {AUDIO_RETENTION_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Panel>

        <Panel
          title="Developer panel"
          description="Shows renderer details for the avatar"
          actions={
            <Button size="sm" aria-pressed={settings.showDeveloperPanel} onClick={() => update({ showDeveloperPanel: !settings.showDeveloperPanel })}>
              {settings.showDeveloperPanel ? 'On' : 'Off'}
            </Button>
          }
        >
          {!settings.showDeveloperPanel ? (
            <p className="text-sm text-muted-foreground">Turn this on to see renderer statistics.</p>
          ) : orbStats ? (
            <dl className="grid grid-cols-2 gap-2 font-mono text-xs">
              <div>
                <dt className="text-muted-foreground">Renderer</dt>
                <dd className="text-foreground">{orbStats.renderer}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Particles</dt>
                <dd className="text-foreground">{orbStats.particles}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Frame</dt>
                <dd className="text-foreground">{orbStats.frameMs.toFixed(1)} ms</dd>
              </div>
            </dl>
          ) : (
            <EmptyState title="Waiting for the avatar" description="Statistics appear once the avatar has drawn a frame." />
          )}
        </Panel>
      </div>
    </div>
  );
}

export function PrivacyView() {
  const { state } = useSimulation();
  const { settings, receipts } = state;

  return (
    <div className="flex flex-col">
      <PageHeader title="Privacy and permissions" description="What this preview does with your data." />
      <div className="grid gap-4 p-6 md:grid-cols-2">
        <Panel title="Data handling">
          <ul className="flex flex-col gap-3 text-sm text-muted-foreground">
            <li>All records in this preview are synthetic and live only in this browser tab.</li>
            <li>No model, transcription service or sync endpoint is called.</li>
            <li>
              Audio retention is set to <span className="text-foreground">{settings.audioRetention}</span> in the real product.
            </li>
            <li>
              Memory is <Pill tone={settings.memoryEnabled ? 'success' : 'neutral'}>{settings.memoryEnabled ? 'on' : 'off'}</Pill>.
            </li>
          </ul>
        </Panel>
        <Panel title="Action receipts" description="Every simulated action that changed state">
          {receipts.length === 0 ? (
            <EmptyState title="No receipts" description="Approved or rejected actions are recorded here." />
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {receipts.map((receipt) => (
                <li key={receipt.id} className="text-muted-foreground">
                  <span className="text-foreground">{receipt.tool}</span> · {receipt.outcome} · {receipt.at}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
