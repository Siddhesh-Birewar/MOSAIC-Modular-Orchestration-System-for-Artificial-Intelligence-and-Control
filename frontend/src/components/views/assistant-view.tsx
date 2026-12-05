'use client';

import { Play } from 'lucide-react';
import { createId, useSimulation } from '@/lib/simulation/store';
import type { Automation, Plugin } from '@/lib/simulation/types';
import { Button } from '@/components/ui/button';
import { EmptyState, PageHeader, Panel, Pill, PreviewNotice } from '@/components/ui/primitives';

const RISK_TONE: Record<Plugin['risk'], 'success' | 'warning' | 'danger'> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
};

const HEALTH_LABEL: Record<Plugin['health'], string> = {
  healthy: 'Healthy',
  'not-configured': 'Not configured',
  unavailable: 'Unavailable',
};

export function AutomationsView() {
  const { state } = useSimulation();
  const receipts = state.receipts;

  return (
    <div className="flex flex-col">
      <PageHeader title="Automations" description="Scheduled and manual flows. Runs are simulated; nothing outside this preview changes." />
      <div className="grid gap-4 p-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {state.automations.map((automation) => (
            <AutomationCard key={automation.id} automation={automation} />
          ))}
        </div>
        <Panel title="Receipts" description="Record of every simulated action">
          {receipts.length === 0 ? (
            <EmptyState title="No receipts yet" description="Approved or rejected runs are recorded here." />
          ) : (
            <ul className="flex flex-col gap-2 text-sm">
              {receipts.map((receipt) => (
                <li key={receipt.id} className="flex flex-col gap-1 border-b border-border pb-2 last:border-b-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-foreground">{receipt.tool}</span>
                    <Pill tone={receipt.outcome === 'simulated-success' ? 'success' : receipt.outcome === 'rejected' ? 'neutral' : 'warning'}>
                      {receipt.outcome}
                    </Pill>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {receipt.at}: {receipt.detail}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function AutomationCard({ automation }: { automation: Automation }) {
  const { dispatch } = useSimulation();

  return (
    <Panel
      title={automation.name}
      description={automation.trigger}
      actions={
        <>
          {automation.requiresApproval ? <Pill tone="warning">Needs approval</Pill> : null}
          <Button size="sm" aria-pressed={automation.enabled} onClick={() => dispatch({ type: 'toggleAutomation', id: automation.id })}>
            {automation.enabled ? 'Enabled' : 'Disabled'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-muted-foreground marker:text-muted-foreground">
          {automation.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="text-xs text-muted-foreground">Next: {automation.upcoming}</p>

        <div>
          <Button size="sm" onClick={() => dispatch({ type: 'runAutomation', id: automation.id, runId: createId('run') })}>
            <Play size={14} aria-hidden="true" />
            Run simulated
          </Button>
        </div>

        <ul className="flex flex-col gap-2">
          {automation.history.map((run) => (
            <li key={run.id} className="flex flex-col gap-1.5 rounded-md border border-border bg-background p-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">{run.at}</span>
                <Pill tone={run.outcome === 'awaiting-approval' ? 'warning' : run.outcome === 'cancelled' ? 'neutral' : 'success'}>
                  {run.outcome}
                </Pill>
              </div>
              <p className="text-xs text-foreground">{run.detail}</p>
              {run.outcome === 'awaiting-approval' ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="primary" onClick={() => dispatch({ type: 'resolveApproval', automationId: automation.id, runId: run.id, approve: true })}>
                    Approve
                  </Button>
                  <Button size="sm" onClick={() => dispatch({ type: 'resolveApproval', automationId: automation.id, runId: run.id, approve: false })}>
                    Reject
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

export function PluginsView() {
  const { state, dispatch } = useSimulation();

  return (
    <div className="flex flex-col">
      <PageHeader title="Plugins" description="Native tools and MCP servers. Permissions are shown before anything runs." />
      <div className="grid gap-4 p-6 md:grid-cols-2">
        {state.plugins.map((plugin) => (
          <Panel
            key={plugin.id}
            title={plugin.name}
            description={plugin.description}
            actions={
              <Button size="sm" aria-pressed={plugin.enabled} onClick={() => dispatch({ type: 'togglePlugin', id: plugin.id })}>
                {plugin.enabled ? 'Enabled' : 'Disabled'}
              </Button>
            }
          >
            <div className="flex flex-col gap-3 text-xs">
              <div className="flex flex-wrap gap-2">
                <Pill>{plugin.kind}</Pill>
                <Pill tone={RISK_TONE[plugin.risk]}>{plugin.risk} risk</Pill>
                <Pill tone={plugin.health === 'healthy' ? 'success' : 'neutral'}>{HEALTH_LABEL[plugin.health]}</Pill>
                {plugin.approvalRequired ? <Pill tone="warning">Approval required</Pill> : null}
              </div>
              <div>
                <h3 className="mb-1 font-medium text-muted-foreground">Permissions</h3>
                <ul className="flex list-disc flex-col gap-0.5 pl-4 text-foreground">
                  {plugin.permissions.map((permission) => (
                    <li key={permission}>{permission}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

export function ModelsView() {
  return (
    <div className="flex flex-col">
      <PageHeader title="Models" description="Which model answers which task." />
      <div className="flex flex-col gap-4 p-6">
        <PreviewNotice>No model provider is connected. Replies in this preview are canned text and no request is sent.</PreviewNotice>
        <Panel title="Routing">
          <p className="text-sm text-muted-foreground">
            Routing options appear here once a provider is connected. Each task keeps the model it was run with in its receipt.
          </p>
        </Panel>
      </div>
    </div>
  );
}

export function ResourcesView() {
  return (
    <div className="flex flex-col">
      <PageHeader title="Resources" description="Background work and the resources it needs." />
      <div className="flex flex-col gap-4 p-6">
        <Panel title="Background queue">
          <ul className="flex flex-col gap-2 text-sm">
            <li className="flex items-center justify-between gap-3">
              <span className="text-foreground">Grammar pass for capture sessions</span>
              <Pill tone="warning">Deferred</Pill>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="text-foreground">Document OCR</span>
              <Pill tone="success">Idle</Pill>
            </li>
          </ul>
        </Panel>
        <PreviewNotice>Work is deferred when the device is busy or on battery. Deferred items resume automatically.</PreviewNotice>
      </div>
    </div>
  );
}
