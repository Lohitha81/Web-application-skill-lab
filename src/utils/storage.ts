import {
  OfflineActivity,
  UserProfile,
  UserWorkspaceState,
} from '../types/detox';
import { detectUserTimezone } from './time';

const USERS_KEY = 'detox_users_v1';
const ACTIVE_USER_KEY = 'detox_active_user_id_v1';
const WORKSPACE_PREFIX = 'detox_workspace_v1_';

export const DEFAULT_ACTIVITIES: OfflineActivity[] = [
  {
    id: 'act-journal',
    title: 'Paper Journal & Fountain Pen',
    durationLabel: '15–25 min',
    description: 'Write three unhurried lines about what felt grounding today, then close the notebook for the night.',
    category: 'Reflection',
    custom: false,
    image: '/src/assets/images/analog_journal_ritual_1797577069333.jpg',
  },
  {
    id: 'act-walk',
    title: 'Twilight Neighborhood Walk',
    durationLabel: '20–30 min',
    description: 'Step outside without headphones or a phone screen. Notice cool evening air and warm porch lights.',
    category: 'Movement',
    custom: false,
    image: '/src/assets/images/twilight_walk_path_1797577068322.jpg',
  },
  {
    id: 'act-tea',
    title: 'Herbal Tea & Paperback Chapter',
    durationLabel: '30 min',
    description: 'Steep chamomile or roasted barley tea, dim overhead lights, and read a physical book under a warm lamp.',
    category: 'Rest',
    custom: false,
    image: '/src/assets/images/evening_window_dusk_1797577067975.jpg',
  },
  {
    id: 'act-stretch',
    title: 'Floor Mobility & Slow Breathing',
    durationLabel: '10–15 min',
    description: 'Release neck and shoulder tension on a mat with four-second inhales and six-second exhales.',
    category: 'Movement',
    custom: false,
  },
];

export const DEFAULT_BLOCKED_DOMAINS = [
  'x.com',
  'instagram.com',
  'reddit.com',
  'youtube.com',
  'tiktok.com',
  'news.ycombinator.com',
];

export function createStarterBlocks() {
  const now = new Date().toISOString();
  return [
    {
      id: 'blk-evening-winddown',
      label: 'Evening Wind-Down',
      category: 'Sleep Wind-Down' as const,
      startTime: '20:00',
      endTime: '07:00',
      recurrence: 'daily' as const,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
      syncToCalendar: true,
      createdAt: now,
    },
    {
      id: 'blk-family-dinner',
      label: 'Family Dinner Table',
      category: 'Family Dinner' as const,
      startTime: '18:30',
      endTime: '19:30',
      recurrence: 'weekdays' as const,
      daysOfWeek: [1, 2, 3, 4, 5],
      enabled: true,
      syncToCalendar: true,
      createdAt: now,
    },
    {
      id: 'blk-sunday-sabbath',
      label: 'Sunday Analog Sabbath',
      category: 'Sunday Sabbath' as const,
      startTime: '09:00',
      endTime: '18:00',
      recurrence: 'sundays' as const,
      daysOfWeek: [0],
      enabled: false,
      syncToCalendar: true,
      createdAt: now,
    },
  ];
}

export function createEmptyWorkspace(): UserWorkspaceState {
  return {
    blocks: createStarterBlocks(),
    activities: DEFAULT_ACTIVITIES,
    activeSession: null,
    pendingMoodSessionId: null,
    completedSessions: [],
    partners: [],
    blockedDomains: DEFAULT_BLOCKED_DOMAINS,
  };
}

export async function hashPassword(password: string): Promise<string> {
  try {
    const data = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return btoa(password);
  }
}

export function loadUsers(): UserProfile[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUsers(users: UserProfile[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getOrCreateGuestProfile(): UserProfile {
  const users = loadUsers();
  const activeId = localStorage.getItem(ACTIVE_USER_KEY);
  const existing = users.find((u) => u.id === activeId) || users[0];
  if (existing) {
    localStorage.setItem(ACTIVE_USER_KEY, existing.id);
    return existing;
  }

  const guest: UserProfile = {
    id: 'local-evening-profile',
    name: 'Evening Profile',
    email: 'local@device',
    timezone: detectUserTimezone(),
    reminderLeadMinutes: 15,
    pushAlertsEnabled: false,
    emailAlertsEnabled: false,
    createdAt: new Date().toISOString(),
  };
  saveUsers([guest]);
  localStorage.setItem(ACTIVE_USER_KEY, guest.id);
  return guest;
}

export function setActiveUserId(userId: string) {
  localStorage.setItem(ACTIVE_USER_KEY, userId);
}

export function loadWorkspace(userId: string): UserWorkspaceState {
  try {
    const raw = localStorage.getItem(`${WORKSPACE_PREFIX}${userId}`);
    if (!raw) {
      const initial = createEmptyWorkspace();
      saveWorkspace(userId, initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<UserWorkspaceState>;
    return {
      blocks: Array.isArray(parsed.blocks) ? parsed.blocks : createStarterBlocks(),
      activities: Array.isArray(parsed.activities) && parsed.activities.length > 0 ? parsed.activities : DEFAULT_ACTIVITIES,
      activeSession: parsed.activeSession ?? null,
      pendingMoodSessionId: parsed.pendingMoodSessionId ?? null,
      completedSessions: Array.isArray(parsed.completedSessions) ? parsed.completedSessions : [],
      partners: Array.isArray(parsed.partners) ? parsed.partners : [],
      blockedDomains: Array.isArray(parsed.blockedDomains) ? parsed.blockedDomains : DEFAULT_BLOCKED_DOMAINS,
      lastIcsExportAt: parsed.lastIcsExportAt,
    };
  } catch {
    return createEmptyWorkspace();
  }
}

export function saveWorkspace(userId: string, state: UserWorkspaceState) {
  localStorage.setItem(`${WORKSPACE_PREFIX}${userId}`, JSON.stringify(state));
}
