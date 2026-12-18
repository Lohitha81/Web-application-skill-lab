import React from 'react';
import { CompletedSession } from '../types/detox';
import {
  calculateStreakDays,
  formatMinutesAsHoursLabel,
  getWeeklyHoursSeries,
} from '../utils/time';

interface InsightsDashboardProps {
  sessions: CompletedSession[];
  onStartQuickDetox: () => void;
}

export const InsightsDashboard: React.FC<InsightsDashboardProps> = ({
  sessions,
  onStartQuickDetox,
}) => {
  const totalUnpluggedHours = (
    sessions.reduce((sum, s) => sum + s.actualDurationMs, 0) / 3_600_000
  ).toFixed(1);
  const completedCount = sessions.filter((s) => s.completedFull).length;
  const streakDays = calculateStreakDays(sessions);
  const moodEntries = sessions.filter((s) => typeof s.moodScore === 'number');
  const avgMood =
    moodEntries.length > 0
      ? (
          moodEntries.reduce((sum, s) => sum + (s.moodScore || 0), 0) / moodEntries.length
        ).toFixed(1)
      : '—';

  const weeklySeries = getWeeklyHoursSeries(sessions);
  const maxWeeklyHours = Math.max(2, ...weeklySeries.map((d) => d.hours));

  return (
    <section aria-labelledby="insights-heading" className="space-y-8">
      <div className="border-b border-white/[0.08] pb-4">
        <h2 id="insights-heading" className="font-display text-2xl font-medium text-[#F2EEE6]">
          Unplugged Progress &amp; Mood Trends
        </h2>
        <p className="mt-1 text-sm text-[#9BA3AE]">
          Tracked strictly from your completed detox sessions on this device.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-5">
          <p className="text-xs text-[#9BA3AE]">Total Unplugged</p>
          <p className="font-mono-tabular mt-2 text-3xl font-medium text-[#F2EEE6]">
            {totalUnpluggedHours}h
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-5">
          <p className="text-xs text-[#9BA3AE]">Completed Sessions</p>
          <p className="font-mono-tabular mt-2 text-3xl font-medium text-[#F2EEE6]">
            {completedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-5">
          <p className="text-xs text-[#9BA3AE]">Current Streak</p>
          <p className="font-mono-tabular mt-2 text-3xl font-medium text-[#C9A46B]">
            {streakDays} {streakDays === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-5">
          <p className="text-xs text-[#9BA3AE]">Avg. Refreshed Score</p>
          <p className="font-mono-tabular mt-2 text-3xl font-medium text-[#7C9A8E]">
            {avgMood === '—' ? '—' : `${avgMood} / 5`}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-lg font-medium text-[#F2EEE6]">
            7-Day Unplugged Rhythm
          </h3>
          <span className="text-xs text-[#9BA3AE]">Hours per day</span>
        </div>

        <div className="mt-6 grid grid-cols-7 items-end gap-3 h-40">
          {weeklySeries.map((day) => {
            const heightPct = Math.max(4, Math.round((day.hours / maxWeeklyHours) * 100));
            return (
              <div key={day.dateKey} className="flex h-full flex-col items-center justify-end gap-2">
                <span className="font-mono-tabular text-[11px] text-[#9BA3AE]">
                  {day.hours > 0 ? `${day.hours}h` : '0h'}
                </span>
                <div className="flex w-full max-w-[36px] flex-1 items-end rounded-t-lg bg-[#0E1114] p-1">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-md transition-all ${
                      day.hours > 0 ? 'bg-[#C9A46B]' : 'bg-[#222832]'
                    }`}
                  />
                </div>
                <span className="text-xs text-[#9BA3AE]">{day.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-6">
        <h3 className="font-display text-lg font-medium text-[#F2EEE6]">Session Log</h3>

        {sessions.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/10 bg-[#0E1114] p-8 text-center">
            <p className="text-sm text-[#B4BCC6]">No completed detox sessions recorded yet.</p>
            <p className="mt-1 text-xs text-[#8C95A2]">
              Complete an evening wind-down or short focus block to build your streak and mood trend.
            </p>
            <button
              type="button"
              onClick={onStartQuickDetox}
              className="mt-4 min-h-[44px] rounded-lg bg-[#C9A46B] px-4 py-2 text-sm font-medium text-[#0E1114] hover:bg-[#D6B57F]"
            >
              Start First Detox Session
            </button>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-white/[0.06]">
            {sessions.slice(0, 15).map((s) => {
              const durationMin = Math.max(1, Math.round(s.actualDurationMs / 60_000));
              const endedLabel = new Date(s.endedAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              });
              return (
                <div
                  key={s.id}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-[#F2EEE6]">{s.label}</p>
                    <p className="mt-0.5 text-xs text-[#9BA3AE] tabular-nums">
                      <span>{endedLabel}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatMinutesAsHoursLabel(durationMin)}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{s.completedFull ? 'Completed' : 'Ended early'}</span>
                      {s.endedEarlyReason && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{s.endedEarlyReason}</span>
                        </>
                      )}
                    </p>
                    {s.moodNote && (
                      <p className="mt-1 text-xs italic text-[#B4BCC6]">&ldquo;{s.moodNote}&rdquo;</p>
                    )}
                  </div>

                  {typeof s.moodScore === 'number' && (
                    <div className="text-xs font-medium text-[#7C9A8E] tabular-nums shrink-0">
                      Refreshed: {s.moodScore} / 5
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
