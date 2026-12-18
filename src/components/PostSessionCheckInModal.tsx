import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { CompletedSession } from '../types/detox';
import { formatMinutesAsHoursLabel } from '../utils/time';

interface PostSessionCheckInModalProps {
  session: CompletedSession;
  onSubmit: (sessionId: string, moodScore: 1 | 2 | 3 | 4 | 5, moodNote: string) => void;
  onSkip: () => void;
}

const MOOD_LEVELS: { score: 1 | 2 | 3 | 4 | 5; label: string }[] = [
  { score: 1, label: 'Wired' },
  { score: 2, label: 'Restless' },
  { score: 3, label: 'Settled' },
  { score: 4, label: 'Calm' },
  { score: 5, label: 'Refreshed' },
];

export const PostSessionCheckInModal: React.FC<PostSessionCheckInModalProps> = ({
  session,
  onSubmit,
  onSkip,
}) => {
  const [moodScore, setMoodScore] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [moodNote, setMoodNote] = useState('');

  const actualMinutes = Math.max(1, Math.round(session.actualDurationMs / 60_000));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(session.id, moodScore, moodNote.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkin-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151920] p-6 text-[#E6E2DA] shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-[#7C9A8E]">
              {session.completedFull ? 'Session completed' : 'Session ended early'} ·{' '}
              <span className="tabular-nums">{formatMinutesAsHoursLabel(actualMinutes)}</span>
            </p>
            <h2 id="checkin-title" className="font-display mt-1 text-xl font-medium text-[#F2EEE6]">
              How refreshed do you feel?
            </h2>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Skip mood check-in"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#9BA3AE] hover:bg-white/5 hover:text-[#E6E2DA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          <div className="grid grid-cols-5 gap-2">
            {MOOD_LEVELS.map((item) => {
              const selected = moodScore === item.score;
              return (
                <button
                  key={item.score}
                  type="button"
                  onClick={() => setMoodScore(item.score)}
                  className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors ${
                    selected
                      ? 'border-[#C9A46B] bg-[#C9A46B]/15 text-[#F2EEE6]'
                      : 'border-white/10 bg-[#0E1114] text-[#9BA3AE] hover:border-white/20'
                  }`}
                >
                  <span className="font-mono-tabular text-base font-medium">{item.score}</span>
                  <span className="mt-0.5 text-[11px]">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="mood-note" className="block text-xs font-medium text-[#B4BCC6]">
              Optional 1-line note
            </label>
            <input
              id="mood-note"
              type="text"
              maxLength={120}
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="e.g. Falling asleep felt noticeably easier tonight"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3.5 text-sm text-[#F2EEE6] placeholder:text-[#636C78] focus:border-[#C9A46B] focus:outline-none"
            />
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[44px] rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-[#9BA3AE] hover:text-[#E6E2DA]"
            >
              Skip
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#C9A46B] px-5 py-2 text-sm font-medium text-[#0E1114] hover:bg-[#D6B57F]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Save Check-In
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
