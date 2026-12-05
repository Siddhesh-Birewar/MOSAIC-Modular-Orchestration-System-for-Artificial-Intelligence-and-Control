import type { OrbEngineStats } from '@/lib/orb/orb-engine';
import type { ViewId } from '@/lib/simulation/types';
import { HomeView } from './home-view';
import { ChatView } from './chat-view';
import { CaptureView } from './capture-view';
import { KnowledgeView, LearningView } from './knowledge-view';
import { MemoryView, TasksView, CalendarView } from './personal-view';
import { ProjectsView, DocumentsView } from './work-view';
import { AutomationsView, PluginsView, ModelsView, ResourcesView } from './assistant-view';
import { SettingsView, PrivacyView } from './system-view';

export function ViewRenderer({ view, orbStats }: { view: ViewId; orbStats: OrbEngineStats | null }) {
  switch (view) {
    case 'home':
      return <HomeView />;
    case 'chat':
      return <ChatView />;
    case 'capture':
      return <CaptureView />;
    case 'knowledge':
      return <KnowledgeView />;
    case 'learning':
      return <LearningView />;
    case 'memory':
      return <MemoryView />;
    case 'tasks':
      return <TasksView />;
    case 'calendar':
      return <CalendarView />;
    case 'projects':
      return <ProjectsView />;
    case 'documents':
      return <DocumentsView />;
    case 'automations':
      return <AutomationsView />;
    case 'plugins':
      return <PluginsView />;
    case 'models':
      return <ModelsView />;
    case 'resources':
      return <ResourcesView />;
    case 'settings':
      return <SettingsView orbStats={orbStats} />;
    case 'privacy':
      return <PrivacyView />;
    default:
      return <HomeView />;
  }
}
