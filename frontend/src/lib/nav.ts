import {
  Bot,
  Brain,
  CalendarDays,
  Cpu,
  FileText,
  FolderKanban,
  GraduationCap,
  Home,
  Library,
  ListChecks,
  MessageSquare,
  Mic,
  Plug,
  Settings,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import type { ViewId } from '@/lib/simulation/types';

export interface NavItem {
  id: ViewId;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'home', label: 'Home', icon: Home },
      { id: 'chat', label: 'Chat', icon: MessageSquare },
      { id: 'capture', label: 'Capture', icon: Mic },
    ],
  },
  {
    label: 'Personal',
    items: [
      { id: 'knowledge', label: 'Knowledge', icon: Library },
      { id: 'learning', label: 'Learning', icon: GraduationCap },
      { id: 'memory', label: 'Memory', icon: Brain },
      { id: 'tasks', label: 'Tasks', icon: ListChecks },
      { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    ],
  },
  {
    label: 'Development',
    items: [
      { id: 'projects', label: 'Projects', icon: FolderKanban },
      { id: 'documents', label: 'Documents', icon: FileText },
    ],
  },
  {
    label: 'Assistant',
    items: [
      { id: 'automations', label: 'Automations', icon: Workflow },
      { id: 'plugins', label: 'Plugins', icon: Plug },
      { id: 'models', label: 'Models', icon: Cpu },
      { id: 'resources', label: 'Resources', icon: Bot },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'privacy', label: 'Privacy and permissions', icon: ShieldCheck },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export function navItemFor(view: ViewId): NavItem {
  return ALL_NAV_ITEMS.find((item) => item.id === view) ?? ALL_NAV_ITEMS[0];
}
