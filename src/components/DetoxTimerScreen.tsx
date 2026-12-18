import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Mail, Minimize2, ShieldAlert, WifiOff } from 'lucide-react';
import { AccountabilityPartner, ActiveSession, OfflineActivity } from '../types/detox';
import { formatClockInTimezone, formatDurationHMS } from '../utils/time';

interface DetoxTimerScreenProps {
  session: ActiveSession;
  activity?: OfflineActivity;
  timezone: string;
  partners: AccountabilityPartner[];
  isOnline: boolean;
  onMinimize: () => void;
  onCompleteFull: () => void;
  onEndEarly: (reason: string, notifyPartners: boolean) => void;
}

const CONFIRM_PHRASE = 'I choose to step back online early';

export const DetoxTimerScreen: React.FC<DetoxTimerScreenProps> = ({
  session,
  activity,
  timezone,
  partners,
  isOnline,
  onMinimize,
  onCompleteFull,
  onEndEarly,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showFrictionModal, setShowFrictionModal] = useState(false);
  const [phraseInput, setPhraseInput] = useState('');
  const [reason, setReason] = useState('Urgent personal or family matter');
  const [notifyPartners, setNotifyPartners] = useState(
    partners.some((p) => p.notifyOnEarlyExit)
  );
  const [pasteBlockedNotice, setPasteBlockedNotice] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= session.plannedEndAt) {
        onCompleteFull();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [session.plannedEndAt, onCompleteFull]);

  const remainingMs = Math.max(0, session.plannedEndAt - nowMs);
  const elapsedMs = Math.max(0, nowMs - session.startedAt);
  const progress = Math.min(1, Math.max(0, elapsedMs / Math.max(1, session.plannedDurationMs)));
  const radius = 126;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const phraseMatches = phraseInput.trim() === CONFIRM_PHRASE;
  const earlyExitPartners = partners.filter((p) => p.notifyOnEarlyExit);

  const handleConfirmEarlyExit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phraseMatches) return;
    if (notifyPartners && earlyExitPartners.length > 0) {
      const emails = earlyExitPartners
        .map((p) => p.contact)
        .filter((c) => c.includes('@'));
      if (emails.length > 0) {
        const subject = encodeURIComponent(`Digital Detox check-in: ended "${session.label}" early`);
        const body = encodeURIComponent(
          `Hi,\n\nI stepped back online early from my "${session.label}" detox session (${formatDurationHMS(remainingMs)} remaining).\nReason: ${reason}\n\nWanted to stay accountable.`
        );
        window.location.href = `mailto:${emails.join(',')}?subject=${subject}&body=${body}`;
      }
    }
    onEndEarly(reason, notifyPartners && earlyExitPartners.length > 0);
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#E6E2DA]">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-between px-6 py-8">
        <div className="flex items-center justify-between gap-4">
          <div className="text-xs text-[#9BA3AE]">
            <span>{session.label}</span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">
              Ends at {formatClockInTimezone(new Date(session.plannedEndAt), timezone)}
            </span>
          </div>

          <button
            type="button"
            onClick={onMinimize}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#14181E] px-3 py-1.5 text-xs font-medium text-[#B4BCC6] transition-colors hover:border-white/20 hover:text-[#F2EEE6]"
          >
            <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            Minimize
          </button>
        </div>

        <main className="my-auto flex flex-col items-center py-10 text-center">
          <div className="relative flex items-center justify-center">
            <svg
              width="290"
              height="290"
              viewBox="0 0 290 290"
              className="-rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="145"
                cy="145"
                r={radius}
                fill="none"
                stroke="#1B2028"
                strokeWidth="8"
              />
              <circle
                cx="145"
                cy="145"
                r={radius}
                fill="none"
                stroke="#C9A46B"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-700 ease-out"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs font-medium text-[#8C95A2]">Time Remaining</span>
              <span className="font-mono-tabular mt-2 text-4xl font-medium tracking-tight text-[#F4EFE6] sm:text-5xl">
                {formatDurationHMS(remainingMs)}
              </span>
              <span className="mt-2 text-xs text-[#7C9A8E] tabular-nums">
                {Math.round(progress * 100)}% complete
              </span>
            </div>
          </div>

          <h1 className="font-display mt-8 max-w-lg text-2xl font-medium text-[#F2EEE6] text-balance sm:text-3xl">
            Step away from notifications and let the evening settle.
          </h1>

          {activity && (
            <div className="mt-6 w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#14181E] p-5 text-left">
              <p className="text-xs text-[#9BA3AE]">
                Tonight&apos;s Offline Ritual · {activity.durationLabel}
              </p>
              <p className="mt-1.5 text-base font-medium text-[#F2EEE6]">{activity.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-[#9BA3AE]">{activity.description}</p>
            </div>
          )}

          <p className="mt-6 flex items-center gap-2 text-xs text-[#8C95A2]">
            {!isOnline ? (
              <>
                <WifiOff className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                <span>Offline — Timer continues uninterrupted</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-[#7C9A8E]" aria-hidden="true" />
                <span>Safe to enable Airplane Mode or put your phone face-down</span>
              </>
            )}
          </p>
        </main>

        <div className="flex flex-col items-center justify-center gap-3 border-t border-white/[0.06] pt-6 sm:flex-row">
          <button
            type="button"
            onClick={() => setShowFrictionModal(true)}
            className="min-h-[44px] rounded-lg border border-white/10 bg-transparent px-5 py-2.5 text-xs font-medium text-[#9BA3AE] transition-colors hover:border-rose-400/40 hover:text-rose-200"
          >
            End Early
          </button>
        </div>
      </div>

      {showFrictionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="early-exit-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151920] p-6 text-[#E6E2DA] shadow-2xl">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#C9A46B]" aria-hidden="true" />
              <div>
                <h2 id="early-exit-title" className="font-display text-xl font-medium text-[#F2EEE6]">
                  Pause before stepping back online
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#9BA3AE]">
                  You still have{' '}
                  <span className="font-mono-tabular text-[#E6E2DA]">
                    {formatDurationHMS(remainingMs)}
                  </span>{' '}
                  left in <span className="text-[#E6E2DA]">{session.label}</span>. Most urges to
                  check a screen pass within two minutes.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmEarlyExit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="early-reason" className="block text-xs font-medium text-[#B4BCC6]">
                  Why are you ending early?
                </label>
                <select
                  id="early-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
                >
                  <option value="Urgent personal or family matter">Urgent personal or family matter</option>
                  <option value="Need a tool or map on my phone">Need a tool or map on my phone</option>
                  <option value="Schedule changed tonight">Schedule changed tonight</option>
                  <option value="Feeling restless / impulsive check">Feeling restless / impulsive check</option>
                </select>
              </div>

              <div>
                <label htmlFor="confirm-phrase" className="block text-xs font-medium text-[#B4BCC6]">
                  Type this exact phrase to unlock:
                </label>
                <p className="mt-1 select-none rounded-lg bg-[#0E1114] px-3 py-2 text-xs font-medium text-[#C9A46B]">
                  {CONFIRM_PHRASE}
                </p>
                <input
                  id="confirm-phrase"
                  type="text"
                  autoComplete="off"
                  value={phraseInput}
                  onChange={(e) => {
                    setPhraseInput(e.target.value);
                    setPasteBlockedNotice(false);
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    setPasteBlockedNotice(true);
                  }}
                  placeholder="Type confirmation phrase..."
                  className="mt-2 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3.5 text-sm text-[#F2EEE6] placeholder:text-[#636C78] focus:border-[#C9A46B] focus:outline-none"
                />
                {pasteBlockedNotice && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Please type the phrase manually rather than pasting.
                  </p>
                )}
              </div>

              {earlyExitPartners.length > 0 && (
                <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#0E1114] px-3.5 py-2">
                  <span className="flex items-center gap-2 text-xs text-[#C5CCD4]">
                    <Mail className="h-3.5 w-3.5 text-[#C9A46B]" aria-hidden="true" />
                    Notify {earlyExitPartners.map((p) => p.name).join(', ')} of early exit
                  </span>
                  <input
                    type="checkbox"
                    checked={notifyPartners}
                    onChange={(e) => setNotifyPartners(e.target.checked)}
                    className="h-4 w-4 accent-[#C9A46B]"
                  />
                </label>
              )}

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowFrictionModal(false);
                    setPhraseInput('');
                  }}
                  className="min-h-[44px] rounded-lg bg-[#C9A46B] px-4 py-2 text-sm font-medium text-[#0E1114] transition-colors hover:bg-[#D6B57F]"
                >
                  Stay Offline
                </button>
                <button
                  type="submit"
                  disabled={!phraseMatches}
                  className="min-h-[44px] rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2 text-sm font-medium text-rose-200 transition-colors hover:bg-rose-950/50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Confirm End Early
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
