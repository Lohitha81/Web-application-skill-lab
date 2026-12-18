import { CompletedSession, DetoxBlock } from '../types/detox';

export const COMMON_TIMEZONES = [
  'America/Los_Angeles',
  'America/Denver',
  'America/Chicago',
  'America/New_York',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Pacific/Auckland',
];

export function detectUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function getTimezoneOptions(currentTz: string): string[] {
  const set = new Set<string>([detectUserTimezone(), currentTz, ...COMMON_TIMEZONES]);
  return Array.from(set).filter(Boolean);
}

export function formatClockInTimezone(date: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 5);
  }
}

export function formatReadableDateInTimezone(date: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDurationHMS(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

export function computeBlockDurationMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return 60;
  const startMin = sh * 60 + sm;
  let endMin = eh * 60 + em;
  if (endMin <= startMin) {
    endMin += 24 * 60;
  }
  return endMin - startMin;
}

export function formatMinutesAsHoursLabel(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function getDaysForRecurrence(
  recurrence: DetoxBlock['recurrence'],
  customDays: number[] = []
): number[] {
  switch (recurrence) {
    case 'daily':
      return [0, 1, 2, 3, 4, 5, 6];
    case 'weekdays':
      return [1, 2, 3, 4, 5];
    case 'weekends':
      return [0, 6];
    case 'sundays':
      return [0];
    case 'custom':
      return customDays.length > 0 ? customDays : [0, 1, 2, 3, 4, 5, 6];
    case 'once':
      return [];
  }
}

export interface NextOccurrenceInfo {
  block: DetoxBlock;
  startsAt: Date;
  endsAt: Date;
  isOngoing: boolean;
  minutesUntilStart: number;
}

export function getNextOccurrence(block: DetoxBlock, now: Date): NextOccurrenceInfo | null {
  if (!block.enabled) return null;

  const [sh, sm] = block.startTime.split(':').map(Number);
  if (Number.isNaN(sh) || Number.isNaN(sm)) return null;
  const durationMinutes = computeBlockDurationMinutes(block.startTime, block.endTime);

  if (block.recurrence === 'once' && block.oneTimeDate) {
    const [y, m, d] = block.oneTimeDate.split('-').map(Number);
    if ([y, m, d].some(Number.isNaN)) return null;
    const start = new Date(y, m - 1, d, sh, sm, 0, 0);
    const end = new Date(start.getTime() + durationMinutes * 60_000);
    if (end.getTime() <= now.getTime()) return null;
    return {
      block,
      startsAt: start,
      endsAt: end,
      isOngoing: now.getTime() >= start.getTime() && now.getTime() < end.getTime(),
      minutesUntilStart: Math.ceil((start.getTime() - now.getTime()) / 60_000),
    };
  }

  const allowedDays =
    block.daysOfWeek.length > 0 ? block.daysOfWeek : getDaysForRecurrence(block.recurrence);

  for (let offset = -1; offset <= 7; offset++) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      sh,
      sm,
      0,
      0
    );
    if (!allowedDays.includes(candidate.getDay())) continue;
    const end = new Date(candidate.getTime() + durationMinutes * 60_000);
    if (end.getTime() > now.getTime()) {
      return {
        block,
        startsAt: candidate,
        endsAt: end,
        isOngoing: now.getTime() >= candidate.getTime() && now.getTime() < end.getTime(),
        minutesUntilStart: Math.ceil((candidate.getTime() - now.getTime()) / 60_000),
      };
    }
  }

  return null;
}

export function getSoonestBlock(blocks: DetoxBlock[], now: Date): NextOccurrenceInfo | null {
  const candidates = blocks
    .map((b) => getNextOccurrence(b, now))
    .filter((item): item is NextOccurrenceInfo => item !== null);
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (a.isOngoing && !b.isOngoing) return -1;
    if (!a.isOngoing && b.isOngoing) return 1;
    return a.startsAt.getTime() - b.startsAt.getTime();
  });
  return candidates[0];
}

export function toLocalDateKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function calculateStreakDays(sessions: CompletedSession[]): number {
  const completedDays = new Set(
    sessions.filter((s) => s.completedFull).map((s) => toLocalDateKey(s.endedAt))
  );
  if (completedDays.size === 0) return 0;

  const today = new Date();
  const todayKey = toLocalDateKey(today.getTime());
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday.getTime());

  let cursor = completedDays.has(todayKey)
    ? today
    : completedDays.has(yesterdayKey)
      ? yesterday
      : null;

  if (!cursor) return 0;

  let streak = 0;
  while (cursor) {
    const key = toLocalDateKey(cursor.getTime());
    if (completedDays.has(key)) {
      streak += 1;
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function getWeeklyHoursSeries(sessions: CompletedSession[]): { label: string; hours: number; dateKey: string }[] {
  const now = new Date();
  const result: { label: string; hours: number; dateKey: string }[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = toLocalDateKey(day.getTime());
    const label = day.toLocaleDateString('en-US', { weekday: 'short' });
    const ms = sessions
      .filter((s) => toLocalDateKey(s.endedAt) === key)
      .reduce((sum, s) => sum + s.actualDurationMs, 0);
    result.push({
      label,
      hours: Number((ms / 3_600_000).toFixed(1)),
      dateKey: key,
    });
  }
  return result;
}
