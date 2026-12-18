import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  Clock,
  Globe,
  Moon,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AccountabilityPartner,
  ActiveSession,
  CompletedSession,
  DetoxBlock,
  NavTab,
  OfflineActivity,
  UserProfile,
  UserWorkspaceState,
} from './types/detox';
import {
  calculateStreakDays,
  computeBlockDurationMinutes,
  formatClockInTimezone,
  formatDurationHMS,
  formatMinutesAsHoursLabel,
  formatReadableDateInTimezone,
  formatTime12h,
  getSoonestBlock,
} from './utils/time';
import {
  getOrCreateGuestProfile,
  loadUsers,
  loadWorkspace,
  saveUsers,
  saveWorkspace,
  setActiveUserId,
} from './utils/storage';
import { playGentleChime } from './utils/icsAndExtension';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { TopNav } from './components/TopNav';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthModal } from './components/AuthModal';
import { ScheduleBuilder } from './components/ScheduleBuilder';
import { OfflineRitualsPanel } from './components/OfflineRitualsPanel';
import { DetoxTimerScreen } from './components/DetoxTimerScreen';
import { PostSessionCheckInModal } from './components/PostSessionCheckInModal';
import { InsightsDashboard } from './components/InsightsDashboard';
import { IntegrationsAndTools } from './components/IntegrationsAndTools';

const QUICK_PRESETS = [
  { id: '30m', label: '30 min', minutes: 30 },
  { id: '1h', label: '1 hour', minutes: 60 },
  { id: '2h', label: '2 hours', minutes: 120 },
  { id: 'overnight', label: 'Until 7:00 AM', minutes: -1 },
];

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => getOrCreateGuestProfile());
  const [workspace, setWorkspace] = useState<UserWorkspaceState>(() =>
    loadWorkspace(getOrCreateGuestProfile().id)
  );
  const [activeTab, setActiveTab] = useState<NavTab>('tonight');
  const [timerMinimized, setTimerMinimized] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState<string>(
    () => workspace.activities[0]?.id || 'act-journal'
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>('1h');
  const [customSessionLabel, setCustomSessionLabel] = useState('Evening Wind-Down');
  const [now, setNow] = useState(() => new Date());
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const notifiedPreRef = useRef<Set<string>>(new Set());

  const isOnline = useOnlineStatus();

  // Persist workspace changes cleanly
  useEffect(() => {
    saveWorkspace(profile.id, workspace);
  }, [profile.id, workspace]);

  // Keep clock and pre-detox check updated
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const soonest = useMemo(
    () => getSoonestBlock(workspace.blocks, now),
    [workspace.blocks, now]
  );

  // Pre-detox reminder notification trigger
  useEffect(() => {
    if (!soonest || soonest.isOngoing) return;
    if (
      soonest.minutesUntilStart > 0 &&
      soonest.minutesUntilStart <= profile.reminderLeadMinutes
    ) {
      const key = `${soonest.block.id}-${soonest.startsAt.toISOString()}`;
      if (!notifiedPreRef.current.has(key)) {
        notifiedPreRef.current.add(key);
        if (
          profile.pushAlertsEnabled &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          new Notification(
            `Your detox starts in ${soonest.minutesUntilStart} minute${soonest.minutesUntilStart === 1 ? '' : 's'}`,
            {
              body: `${soonest.block.label} — wrap up your tasks and choose a screen-free ritual.`,
            }
          );
        }
      }
    }
  }, [soonest, profile.reminderLeadMinutes, profile.pushAlertsEnabled]);

  const finishActiveSession = useCallback(
    (completedFull: boolean, reason?: string, partnerNotified?: boolean) => {
      setWorkspace((prev) => {
        if (!prev.activeSession) return prev;
        const endedAt = completedFull ? prev.activeSession.plannedEndAt : Date.now();
        const actualDurationMs = Math.max(
          60_000,
          endedAt - prev.activeSession.startedAt
        );
        const completed: CompletedSession = {
          id: prev.activeSession.id,
          label: prev.activeSession.label,
          startedAt: prev.activeSession.startedAt,
          endedAt,
          plannedDurationMs: prev.activeSession.plannedDurationMs,
          actualDurationMs,
          completedFull,
          endedEarlyReason: reason,
          partnerNotified,
        };
        return {
          ...prev,
          activeSession: null,
          pendingMoodSessionId: completed.id,
          completedSessions: [completed, ...prev.completedSessions],
        };
      });
      setTimerMinimized(false);
      playGentleChime();

      if (
        completedFull &&
        profile.pushAlertsEnabled &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification('Detox session complete', {
          body: 'Welcome back. Take a moment to log how refreshed you feel.',
        });
      }
    },
    [profile.pushAlertsEnabled]
  );

  // If session expired while offline or tab closed, finalize cleanly on mount/tick
  useEffect(() => {
    if (
      workspace.activeSession &&
      Date.now() >= workspace.activeSession.plannedEndAt
    ) {
      finishActiveSession(true);
    }
  }, [workspace.activeSession, now, finishActiveSession]);

  const startSession = (label: string, durationMinutes: number, blockId?: string) => {
    const startedAt = Date.now();
    const plannedDurationMs = Math.max(1, durationMinutes) * 60_000;
    const session: ActiveSession = {
      id: `ses-${startedAt.toString(36)}`,
      blockId,
      label,
      startedAt,
      plannedEndAt: startedAt + plannedDurationMs,
      plannedDurationMs,
      chosenActivityId: selectedActivityId,
    };
    setWorkspace((prev) => ({
      ...prev,
      activeSession: session,
    }));
    setTimerMinimized(false);
    playGentleChime();
  };

  const handleStartFromPreset = () => {
    let minutes = 60;
    if (selectedPresetId === 'overnight') {
      const target = new Date();
      target.setHours(7, 0, 0, 0);
      if (target.getTime() <= Date.now()) {
        target.setDate(target.getDate() + 1);
      }
      minutes = Math.max(15, Math.round((target.getTime() - Date.now()) / 60_000));
    } else {
      const found = QUICK_PRESETS.find((p) => p.id === selectedPresetId);
      minutes = found ? found.minutes : 60;
    }
    startSession(customSessionLabel.trim() || 'Evening Wind-Down', minutes);
  };

  const handleStartBlockNow = (block: DetoxBlock) => {
    const mins = computeBlockDurationMinutes(block.startTime, block.endTime);
    startSession(block.label, mins, block.id);
  };

  const handleTopCta = () => {
    if (workspace.activeSession) {
      setTimerMinimized(false);
      return;
    }
    if (soonest && soonest.isOngoing) {
      const remainingMin = Math.max(
        5,
        Math.round((soonest.endsAt.getTime() - Date.now()) / 60_000)
      );
      startSession(soonest.block.label, remainingMin, soonest.block.id);
      return;
    }
    handleStartFromPreset();
  };

  const handleUpdateProfile = (patch: Partial<UserProfile>) => {
    setProfile((prev) => {
      const updated = { ...prev, ...patch };
      const users = loadUsers();
      const nextUsers = users.some((u) => u.id === updated.id)
        ? users.map((u) => (u.id === updated.id ? updated : u))
        : [...users, updated];
      saveUsers(nextUsers);
      return updated;
    });
  };

  const handleSwitchUser = (user: UserProfile) => {
    setActiveUserId(user.id);
    setProfile(user);
    const nextWs = loadWorkspace(user.id);
    setWorkspace(nextWs);
    setSelectedActivityId(nextWs.activities[0]?.id || 'act-journal');
  };

  const pendingMoodSession = workspace.pendingMoodSessionId
    ? workspace.completedSessions.find((s) => s.id === workspace.pendingMoodSessionId)
    : undefined;

  const activeActivity = workspace.activities.find(
    (a) => a.id === (workspace.activeSession?.chosenActivityId || selectedActivityId)
  );

  // Distraction-free full-screen timer mode
  if (workspace.activeSession && !timerMinimized) {
    return (
      <>
        <DetoxTimerScreen
          session={workspace.activeSession}
          activity={activeActivity}
          timezone={profile.timezone}
          partners={workspace.partners}
          isOnline={isOnline}
          onMinimize={() => setTimerMinimized(true)}
          onCompleteFull={() => finishActiveSession(true)}
          onEndEarly={(reason, notified) => finishActiveSession(false, reason, notified)}
        />
        <OfflineIndicator />
      </>
    );
  }

  const streakDays = calculateStreakDays(workspace.completedSessions);
  const totalUnpluggedHours = (
    workspace.completedSessions.reduce((sum, s) => sum + s.actualDurationMs, 0) / 3_600_000
  ).toFixed(1);

  return (
    <div className="min-h-screen bg-[#0E1114] pb-24 text-[#E6E2DA] md:pb-12">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onStartQuickDetox={handleTopCta}
        hasActiveSession={!!workspace.activeSession}
      />

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:pt-8">
        {/* Minimized Active Session Strip */}
        {workspace.activeSession && timerMinimized && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C9A46B]/40 bg-[#181D24] px-5 py-3.5">
            <div className="text-sm">
              <span className="font-medium text-[#E5C99B]">
                Active Detox: {workspace.activeSession.label}
              </span>
              <span className="mx-2 text-[#636C78]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-tabular text-[#E6E2DA]">
                {formatDurationHMS(
                  Math.max(0, workspace.activeSession.plannedEndAt - now.getTime())
                )}{' '}
                remaining
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTimerMinimized(false)}
              className="min-h-[40px] rounded-lg bg-[#C9A46B] px-4 py-1.5 text-xs font-medium text-[#0E1114] hover:bg-[#D6B57F]"
            >
              Open Distraction-Free Timer
            </button>
          </div>
        )}

        {/* Pre-Detox Reminder Banner (within lead time) */}
        {!workspace.activeSession &&
          soonest &&
          !soonest.isOngoing &&
          soonest.minutesUntilStart > 0 &&
          soonest.minutesUntilStart <= profile.reminderLeadMinutes && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#7C9A8E]/40 bg-[#141A19] px-5 py-3.5">
              <div className="flex items-center gap-3 text-sm">
                <BellRing className="h-4 w-4 shrink-0 text-[#A8C9BA]" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-[#F2EEE6]">{soonest.block.label}</strong>{' '}
                  starts in{' '}
                  <span className="font-mono-tabular text-[#A8C9BA]">
                    {soonest.minutesUntilStart}m
                  </span>{' '}
                  — wrap up your open tasks.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleStartBlockNow(soonest.block)}
                className="min-h-[40px] rounded-lg bg-[#7C9A8E] px-3.5 py-1.5 text-xs font-medium text-[#0E1114] hover:bg-[#8FB0A3]"
              >
                Begin Early
              </button>
            </div>
          )}

        {activeTab === 'tonight' && (
          <div className="space-y-10">
            {/* Compact Utility Bar (profile, timezone, PWA install) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4 text-xs text-[#9BA3AE]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono-tabular text-[#E6E2DA]">
                  {formatClockInTimezone(now, profile.timezone)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatReadableDateInTimezone(now, profile.timezone)}</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="inline-flex items-center gap-1.5 text-[#B4BCC6] underline-offset-4 hover:text-[#F2EEE6] hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  {profile.name} ({profile.timezone})
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <PWAInstallButton />
              </div>
            </div>

            {/* 2-Column Hero Split */}
            <section className="grid items-stretch gap-8 lg:grid-cols-12">
              <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#151920] p-6 sm:p-8 lg:col-span-7">
                <div>
                  <p className="text-xs font-medium text-[#C9A46B]">
                    Evening Wind-Down · Digital Detox Scheduler
                  </p>
                  <h1 className="font-display mt-3 max-w-xl text-3xl font-medium leading-tight tracking-tight text-[#F4EFE6] text-balance sm:text-4xl">
                    Claim quiet evenings without the pull of another screen.
                  </h1>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#9BA3AE]">
                    Set recurring boundaries, choose an offline ritual before locking away your
                    phone, and keep your timer running even in Airplane Mode.
                  </p>

                  {/* Quick Start Configurator */}
                  <div className="mt-6 space-y-4 border-t border-white/[0.08] pt-6">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="quick-session-label"
                          className="block text-xs font-medium text-[#B4BCC6]"
                        >
                          Session Intent
                        </label>
                        <input
                          id="quick-session-label"
                          type="text"
                          maxLength={50}
                          value={customSessionLabel}
                          onChange={(e) => setCustomSessionLabel(e.target.value)}
                          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-[#B4BCC6]">
                          Duration
                        </span>
                        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                          {QUICK_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => setSelectedPresetId(preset.id)}
                              className={`min-h-[40px] rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                                selectedPresetId === preset.id
                                  ? 'bg-[#252B36] text-[#F2EEE6] ring-1 ring-[#C9A46B]/60'
                                  : 'border border-white/10 bg-[#0E1114] text-[#9BA3AE] hover:text-[#E6E2DA]'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleStartFromPreset}
                        className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#C9A46B] px-5 py-2.5 text-sm font-medium text-[#0E1114] transition-colors hover:bg-[#D6B57F]"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        Begin Evening Detox
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('schedule')}
                        className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-white/10 bg-[#0E1114] px-4 py-2.5 text-sm font-medium text-[#C5CCD4] transition-colors hover:border-white/20 hover:text-[#F2EEE6]"
                      >
                        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                        Edit Recurring Schedule
                      </button>
                    </div>
                  </div>
                </div>

                {/* Next Scheduled Window Footnote */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4 text-xs text-[#9BA3AE]">
                  {soonest ? (
                    <>
                      <span>
                        {soonest.isOngoing ? 'Ongoing schedule:' : 'Next scheduled:'}{' '}
                        <strong className="font-medium text-[#E6E2DA]">
                          {soonest.block.label}
                        </strong>{' '}
                        ({formatTime12h(soonest.block.startTime)} –{' '}
                        {formatTime12h(soonest.block.endTime)})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStartBlockNow(soonest.block)}
                        className="font-medium text-[#C9A46B] hover:underline"
                      >
                        Start this block now
                      </button>
                    </>
                  ) : (
                    <span>No active recurring schedules. Add one under Schedule.</span>
                  )}
                </div>
              </div>

              <div className="relative min-h-[260px] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#151920] lg:col-span-5">
                {!heroImageFailed ? (
                  <img
                    src="/src/assets/images/evening_window_dusk_1797577067975.jpg"
                    alt="Warm evening lamp beside a closed linen journal and tea mug at dusk"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageFailed(true)}
                    className="h-full w-full object-cover lg:h-full"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1A2029] to-[#0E1114] p-8 text-center">
                    <Moon className="h-10 w-10 text-[#C9A46B]" aria-hidden="true" />
                    <p className="font-display mt-3 text-lg text-[#E6E2DA]">Quiet Evening Space</p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1114]/90 via-[#0E1114]/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <p className="text-xs text-[#C9A46B]">Tonight&apos;s Environment</p>
                  <p className="mt-1 text-sm font-medium text-[#F2EEE6]">
                    Dim overhead lighting, leave your phone charging outside the bedroom, and keep
                    tomorrow morning unhurried.
                  </p>
                </div>
              </div>
            </section>

            {/* Full-Width 4-Column Quiet Summary Strip */}
            <section
              aria-label="Evening summary"
              className="grid grid-cols-2 gap-4 lg:grid-cols-4"
            >
              <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-5">
                <p className="text-xs text-[#9BA3AE]">Hours Unplugged</p>
                <p className="font-mono-tabular mt-1.5 text-2xl font-medium text-[#F2EEE6]">
                  {totalUnpluggedHours}h
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-5">
                <p className="text-xs text-[#9BA3AE]">Active Streak</p>
                <p className="font-mono-tabular mt-1.5 text-2xl font-medium text-[#C9A46B]">
                  {streakDays} {streakDays === 1 ? 'day' : 'days'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-5">
                <p className="text-xs text-[#9BA3AE]">Scheduled Windows</p>
                <p className="font-mono-tabular mt-1.5 text-2xl font-medium text-[#F2EEE6]">
                  {workspace.blocks.filter((b) => b.enabled).length}
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-5">
                <p className="text-xs text-[#9BA3AE]">Next Window</p>
                <p className="font-mono-tabular mt-1.5 flex items-center gap-1.5 text-lg font-medium text-[#7C9A8E]">
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {soonest
                    ? soonest.isOngoing
                      ? 'Active Now'
                      : formatMinutesAsHoursLabel(Math.max(1, soonest.minutesUntilStart))
                    : 'None'}
                </p>
              </div>
            </section>

            {/* Offline Activity Rituals */}
            <OfflineRitualsPanel
              activities={workspace.activities}
              selectedActivityId={selectedActivityId}
              onSelectActivity={setSelectedActivityId}
              onAddActivity={(activity: OfflineActivity) =>
                setWorkspace((prev) => ({
                  ...prev,
                  activities: [activity, ...prev.activities],
                }))
              }
              onDeleteActivity={(id: string) =>
                setWorkspace((prev) => ({
                  ...prev,
                  activities: prev.activities.filter((a) => a.id !== id),
                }))
              }
            />
          </div>
        )}

        {activeTab === 'schedule' && (
          <ScheduleBuilder
            blocks={workspace.blocks}
            timezone={profile.timezone}
            onAddBlock={(block) =>
              setWorkspace((prev) => ({ ...prev, blocks: [block, ...prev.blocks] }))
            }
            onToggleBlock={(id) =>
              setWorkspace((prev) => ({
                ...prev,
                blocks: prev.blocks.map((b) =>
                  b.id === id ? { ...b, enabled: !b.enabled } : b
                ),
              }))
            }
            onToggleCalendarSync={(id) =>
              setWorkspace((prev) => ({
                ...prev,
                blocks: prev.blocks.map((b) =>
                  b.id === id ? { ...b, syncToCalendar: !b.syncToCalendar } : b
                ),
              }))
            }
            onDeleteBlock={(id) =>
              setWorkspace((prev) => ({
                ...prev,
                blocks: prev.blocks.filter((b) => b.id !== id),
              }))
            }
            onStartBlockNow={(block) => {
              handleStartBlockNow(block);
            }}
          />
        )}

        {activeTab === 'insights' && (
          <InsightsDashboard
            sessions={workspace.completedSessions}
            onStartQuickDetox={handleTopCta}
          />
        )}

        {activeTab === 'tools' && (
          <IntegrationsAndTools
            profile={profile}
            blocks={workspace.blocks}
            partners={workspace.partners}
            blockedDomains={workspace.blockedDomains}
            lastIcsExportAt={workspace.lastIcsExportAt}
            onUpdateProfile={handleUpdateProfile}
            onOpenAuthModal={() => setShowAuthModal(true)}
            onAddPartner={(partner: AccountabilityPartner) =>
              setWorkspace((prev) => ({
                ...prev,
                partners: [...prev.partners, partner],
              }))
            }
            onRemovePartner={(id: string) =>
              setWorkspace((prev) => ({
                ...prev,
                partners: prev.partners.filter((p) => p.id !== id),
              }))
            }
            onUpdateBlockedDomains={(domains: string[]) =>
              setWorkspace((prev) => ({ ...prev, blockedDomains: domains }))
            }
            onMarkIcsExported={() =>
              setWorkspace((prev) => ({
                ...prev,
                lastIcsExportAt: new Date().toISOString(),
              }))
            }
          />
        )}
      </main>

      {showAuthModal && (
        <AuthModal
          currentUser={profile}
          onClose={() => setShowAuthModal(false)}
          onSwitchUser={handleSwitchUser}
        />
      )}

      {pendingMoodSession && (
        <PostSessionCheckInModal
          session={pendingMoodSession}
          onSubmit={(sessionId, moodScore, moodNote) =>
            setWorkspace((prev) => ({
              ...prev,
              pendingMoodSessionId: null,
              completedSessions: prev.completedSessions.map((s) =>
                s.id === sessionId ? { ...s, moodScore, moodNote } : s
              ),
            }))
          }
          onSkip={() =>
            setWorkspace((prev) => ({ ...prev, pendingMoodSessionId: null }))
          }
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
