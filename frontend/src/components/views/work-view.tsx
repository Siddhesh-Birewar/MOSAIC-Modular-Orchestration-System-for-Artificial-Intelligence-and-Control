'use client';

import { useSimulation } from '@/lib/simulation/store';
import type { DocumentItem } from '@/lib/simulation/types';
import { EmptyState, PageHeader, Panel, Pill, PreviewNotice } from '@/components/ui/primitives';

const INDEX_TONE: Record<DocumentItem['index'], 'success' | 'accent' | 'warning' | 'danger'> = {
  indexed: 'success',
  indexing: 'accent',
  stale: 'warning',
  failed: 'danger',
};

export function ProjectsView() {
  const { state } = useSimulation();

  return (
    <div className="flex flex-col">
      <PageHeader title="Projects" description="Work folders with goals, indexed files and repository status. Read only in this preview." />
      <div className="grid gap-4 p-6 lg:grid-cols-2">
        {state.projects.length === 0 ? (
          <EmptyState title="No projects" description="Projects you create appear here." />
        ) : null}
        {state.projects.map((project) => (
          <Panel
            key={project.id}
            title={project.name}
            description={project.summary}
            actions={<Pill tone={project.indexFreshness === 'fresh' ? 'success' : 'warning'}>Index {project.indexFreshness}</Pill>}
          >
            <div className="flex flex-col gap-4 text-sm">
              <ul className="flex flex-col gap-1.5">
                {project.goals.map((goal) => (
                  <li key={goal.label} className="flex items-center gap-2">
                    <input type="checkbox" checked={goal.done} readOnly aria-label={goal.label} className="size-4 accent-accent" />
                    <span className={goal.done ? 'text-muted-foreground line-through' : 'text-foreground'}>{goal.label}</span>
                  </li>
                ))}
              </ul>

              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-muted-foreground">Indexed files</dt>
                  <dd className="font-mono text-foreground">{project.indexedFiles}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Branch</dt>
                  <dd className="font-mono text-foreground">{project.branch}</dd>
                </div>
              </dl>

              <div className="flex flex-col gap-1">
                <h3 className="text-xs font-medium text-muted-foreground">Working tree</h3>
                <pre className="overflow-x-auto rounded-md border border-border bg-background p-2 font-mono text-xs text-foreground">
                  {project.gitStatus.length > 0 ? project.gitStatus.join('\n') : 'Clean'}
                </pre>
              </div>

              <div className="flex flex-col gap-1">
                <h3 className="text-xs font-medium text-muted-foreground">Recent commits</h3>
                <ul className="flex flex-col gap-1 font-mono text-xs text-foreground">
                  {project.commits.map((commit) => (
                    <li key={commit.hash}>
                      <span className="text-muted-foreground">{commit.hash}</span> {commit.message}
                    </li>
                  ))}
                </ul>
              </div>

              <PreviewNotice>GitHub is not connected to this project.</PreviewNotice>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

export function DocumentsView() {
  const { state } = useSimulation();

  return (
    <div className="flex flex-col">
      <PageHeader title="Documents" description="Imported files, their OCR and their search index state." />
      <div className="p-6">
        {state.documents.length === 0 ? (
          <EmptyState title="No documents" description="Imported documents appear here." />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Imported documents with OCR and index status</caption>
              <thead className="bg-surface text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Name</th>
                  <th scope="col" className="px-3 py-2 font-medium">Collection</th>
                  <th scope="col" className="px-3 py-2 font-medium">Pages</th>
                  <th scope="col" className="px-3 py-2 font-medium">OCR</th>
                  <th scope="col" className="px-3 py-2 font-medium">Index</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {state.documents.map((document) => (
                  <tr key={document.id} className="bg-background">
                    <th scope="row" className="px-3 py-2.5 text-left font-normal text-foreground">
                      {document.name}
                    </th>
                    <td className="px-3 py-2.5 text-muted-foreground">{document.collection}</td>
                    <td className="px-3 py-2.5 font-mono text-muted-foreground">{document.pages}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{document.ocr}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex min-w-32 flex-col gap-1">
                        <Pill tone={INDEX_TONE[document.index]}>{document.index}</Pill>
                        <progress
                          className="h-1 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-accent"
                          max={100}
                          value={document.progress}
                          aria-label={`Indexing progress for ${document.name}`}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
