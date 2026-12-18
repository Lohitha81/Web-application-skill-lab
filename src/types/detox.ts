export type NavTab = 'tonight' | 'schedule' | 'insights' | 'tools';

export type DetoxRecurrence =
  | 'once'
  | 'daily'
  | 'weekdays'
  | 'weekends'
  | 'sundays'
  | 'custom';

export type DetoxCategory =
  | 'Sleep Wind-Down'
  | 'Deep Work'
  | 'Family Dinner'
  | 'Sunday Sabbath'
  | 'Custom';

export interface DetoxBlock {
  id: string;
  label: string;
  category: DetoxCategory;
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  recurrence: DetoxRecurrence;
  daysOfWeek: number[]; // 0 = Sun ... 6 = Sat
  oneTimeDate?: string; // YYYY-MM-DD
  enabled: boolean;
  syncToCalendar: boolean;
  createdAt: string;
}

export interface OfflineActivity {
  id: string;
  title: string;
  durationLabel: string;
  description: string;
  category: 'Rest' | 'Movement' | 'Reflection' | 'Craft';
  custom: boolean;
  image?: string;
}

export interface ActiveSession {
  id: string;
  blockId?: string;
  label: string;
  startedAt: number;
  plannedEndAt: number;
  plannedDurationMs: number;
  chosenActivityId?: string;
}

export interface CompletedSession {
  id: string;
  label: string;
  startedAt: number;
  endedAt: number;
  plannedDurationMs: number;
  actualDurationMs: number;
  completedFull: boolean;
  endedEarlyReason?: string;
  moodScore?: 1 | 2 | 3 | 4 | 5;
  moodNote?: string;
  partnerNotified?: boolean;
}

export interface AccountabilityPartner {
  id: string;
  name: string;
  contact: string;
  notifyOnEarlyExit: boolean;
  addedAt: string;
  lastNotifiedAt?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  timezone: string;
  reminderLeadMinutes: number;
  pushAlertsEnabled: boolean;
  emailAlertsEnabled: boolean;
  createdAt: string;
}

export interface UserWorkspaceState {
  blocks: DetoxBlock[];
  activities: OfflineActivity[];
  activeSession: ActiveSession | null;
  pendingMoodSessionId: string | null;
  completedSessions: CompletedSession[];
  partners: AccountabilityPartner[];
  blockedDomains: string[];
  lastIcsExportAt?: string;
}
