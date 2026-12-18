import React, { useState } from 'react';
import { Calendar, Play, Plus, Trash2 } from 'lucide-react';
import { DetoxBlock, DetoxCategory, DetoxRecurrence } from '../types/detox';
import {
  computeBlockDurationMinutes,
  formatMinutesAsHoursLabel,
  formatTime12h,
  getDaysForRecurrence,
} from '../utils/time';

interface ScheduleBuilderProps {
  blocks: DetoxBlock[];
  timezone: string;
  onAddBlock: (block: DetoxBlock) => void;
  onToggleBlock: (id: string) => void;
  onToggleCalendarSync: (id: string) => void;
  onDeleteBlock: (id: string) => void;
  onStartBlockNow: (block: DetoxBlock) => void;
}

const CATEGORIES: DetoxCategory[] = [
  'Sleep Wind-Down',
  'Deep Work',
  'Family Dinner',
  'Sunday Sabbath',
  'Custom',
];

const RECURRENCE_OPTIONS: { id: DetoxRecurrence; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekdays', label: 'Weekdays' },
  { id: 'weekends', label: 'Weekends' },
  { id: 'sundays', label: 'Sundays' },
  { id: 'custom', label: 'Custom Days' },
  { id: 'once', label: 'One-Time' },
];

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function describeRecurrence(block: DetoxBlock): string {
  switch (block.recurrence) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Mon–Fri';
    case 'weekends':
      return 'Sat–Sun';
    case 'sundays':
      return 'Sundays';
    case 'once':
      return block.oneTimeDate ? `Once on ${block.oneTimeDate}` : 'One-time';
    case 'custom':
      return block.daysOfWeek.map((d) => DAY_LABELS[d]).join(', ') || 'Custom';
  }
}

export const ScheduleBuilder: React.FC<ScheduleBuilderProps> = ({
  blocks,
  timezone,
  onAddBlock,
  onToggleBlock,
  onToggleCalendarSync,
  onDeleteBlock,
  onStartBlockNow,
}) => {
  const [category, setCategory] = useState<DetoxCategory>('Sleep Wind-Down');
  const [label, setLabel] = useState('Evening Wind-Down');
  const [startTime, setStartTime] = useState('20:30');
  const [endTime, setEndTime] = useState('07:00');
  const [recurrence, setRecurrence] = useState<DetoxRecurrence>('daily');
  const [customDays, setCustomDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [oneTimeDate, setOneTimeDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [syncToCalendar, setSyncToCalendar] = useState(true);

  const previewDuration = computeBlockDurationMinutes(startTime, endTime);

  const handleCategorySelect = (cat: DetoxCategory) => {
    setCategory(cat);
    if (cat === 'Sleep Wind-Down') {
      setLabel('Evening Wind-Down');
      setStartTime('20:00');
      setEndTime('07:00');
      setRecurrence('daily');
    } else if (cat === 'Deep Work') {
      setLabel('Deep Work');
      setStartTime('09:00');
      setEndTime('12:00');
      setRecurrence('weekdays');
    } else if (cat === 'Family Dinner') {
      setLabel('Family Dinner');
      setStartTime('18:30');
      setEndTime('19:30');
      setRecurrence('daily');
    } else if (cat === 'Sunday Sabbath') {
      setLabel('Sunday Analog Day');
      setStartTime('08:00');
      setEndTime('20:00');
      setRecurrence('sundays');
    }
  };

  const toggleCustomDay = (dayIndex: number) => {
    setCustomDays((prev) =>
      prev.includes(dayIndex) ? prev.filter((d) => d !== dayIndex) : [...prev, dayIndex].sort()
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = label.trim() || category;
    const newBlock: DetoxBlock = {
      id: `blk-${Date.now().toString(36)}`,
      label: cleanLabel,
      category,
      startTime,
      endTime,
      recurrence,
      daysOfWeek: getDaysForRecurrence(recurrence, customDays),
      oneTimeDate: recurrence === 'once' ? oneTimeDate : undefined,
      enabled: true,
      syncToCalendar,
      createdAt: new Date().toISOString(),
    };
    onAddBlock(newBlock);
  };

  return (
    <section aria-labelledby="schedule-heading" className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-6">
          <h2 id="schedule-heading" className="font-display text-2xl font-medium text-[#F2EEE6]">
            New Detox Block
          </h2>
          <p className="mt-1.5 text-sm text-[#9BA3AE]">
            Scheduled in {timezone}. Overnight windows roll naturally past midnight.
          </p>

          <form onSubmit={handleCreate} className="mt-6 space-y-5">
            <div>
              <span className="block text-xs font-medium text-[#B4BCC6]">Preset Intent</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategorySelect(cat)}
                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      category === cat
                        ? 'bg-[#C9A46B] text-[#0E1114]'
                        : 'border border-white/10 bg-[#0E1114] text-[#B4BCC6] hover:border-white/20 hover:text-[#F2EEE6]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="block-label" className="block text-xs font-medium text-[#B4BCC6]">
                Block Label
              </label>
              <input
                id="block-label"
                type="text"
                maxLength={60}
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Evening Wind-Down"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3.5 text-sm text-[#F2EEE6] placeholder:text-[#636C78] focus:border-[#C9A46B] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="block-start" className="block text-xs font-medium text-[#B4BCC6]">
                  Starts
                </label>
                <input
                  id="block-start"
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="block-end" className="block text-xs font-medium text-[#B4BCC6]">
                  Ends
                </label>
                <input
                  id="block-end"
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
                />
              </div>
            </div>

            <p className="text-xs text-[#9BA3AE] tabular-nums">
              Duration: <span className="font-medium text-[#E6E2DA]">{formatMinutesAsHoursLabel(previewDuration)}</span>
              {endTime <= startTime && ' · Overnight into next morning'}
            </p>

            <div>
              <span className="block text-xs font-medium text-[#B4BCC6]">Cadence</span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {RECURRENCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRecurrence(opt.id)}
                    className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      recurrence === opt.id
                        ? 'bg-[#252B36] text-[#F2EEE6] ring-1 ring-[#C9A46B]/60'
                        : 'border border-white/10 bg-[#0E1114] text-[#9BA3AE] hover:text-[#E6E2DA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {recurrence === 'custom' && (
              <div className="grid grid-cols-7 gap-1.5">
                {DAY_LABELS.map((dayName, idx) => {
                  const selected = customDays.includes(idx);
                  return (
                    <button
                      key={dayName}
                      type="button"
                      onClick={() => toggleCustomDay(idx)}
                      className={`min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                        selected
                          ? 'bg-[#C9A46B] text-[#0E1114]'
                          : 'border border-white/10 bg-[#0E1114] text-[#9BA3AE]'
                      }`}
                    >
                      {dayName}
                    </button>
                  );
                })}
              </div>
            )}

            {recurrence === 'once' && (
              <div>
                <label htmlFor="block-date" className="block text-xs font-medium text-[#B4BCC6]">
                  Date
                </label>
                <input
                  id="block-date"
                  type="date"
                  required
                  value={oneTimeDate}
                  onChange={(e) => setOneTimeDate(e.target.value)}
                  className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
                />
              </div>
            )}

            <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-lg border border-white/[0.08] bg-[#0E1114] px-3.5 py-2">
              <span className="text-xs font-medium text-[#C5CCD4]">
                Include as Busy in Calendar (.ics) export
              </span>
              <input
                type="checkbox"
                checked={syncToCalendar}
                onChange={(e) => setSyncToCalendar(e.target.checked)}
                className="h-4 w-4 accent-[#C9A46B]"
              />
            </label>

            <button
              type="submit"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#C9A46B] px-4 py-2.5 text-sm font-medium text-[#0E1114] transition-colors hover:bg-[#D6B57F]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Save Detox Block
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <h3 className="font-display text-xl font-medium text-[#F2EEE6]">
              Scheduled Windows
            </h3>
            <p className="mt-1 text-xs text-[#9BA3AE]">
              {blocks.filter((b) => b.enabled).length} active · {blocks.length} total
            </p>
          </div>
        </div>

        {blocks.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-white/15 bg-[#151920]/60 p-8 text-center">
            <p className="text-sm text-[#B4BCC6]">No detox windows scheduled yet.</p>
            <p className="mt-1 text-xs text-[#8C95A2]">
              Create an evening wind-down or Sunday analog block on the left.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#151920]">
            {blocks.map((block) => {
              const durationMin = computeBlockDurationMinutes(block.startTime, block.endTime);
              return (
                <div
                  key={block.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-3">
                      <h4
                        className={`truncate text-base font-medium ${
                          block.enabled ? 'text-[#F2EEE6]' : 'text-[#7A8491]'
                        }`}
                      >
                        {block.label}
                      </h4>
                    </div>
                    <p className="mt-1 text-xs text-[#9BA3AE] tabular-nums">
                      <span>{describeRecurrence(block)}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {formatTime12h(block.startTime)} – {formatTime12h(block.endTime)}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatMinutesAsHoursLabel(durationMin)}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{block.enabled ? 'Active' : 'Paused'}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartBlockNow(block)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#C9A46B]/40 bg-[#C9A46B]/10 px-3 py-1.5 text-xs font-medium text-[#E5C99B] transition-colors hover:bg-[#C9A46B]/20 whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Start Now
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleCalendarSync(block.id)}
                      aria-pressed={block.syncToCalendar}
                      title="Toggle Busy calendar sync"
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        block.syncToCalendar
                          ? 'border-[#7C9A8E]/40 bg-[#7C9A8E]/10 text-[#A8C9BA]'
                          : 'border-white/10 bg-[#0E1114] text-[#7A8491]'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {block.syncToCalendar ? 'Busy Sync' : 'Local Only'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleBlock(block.id)}
                      className="min-h-[40px] rounded-lg border border-white/10 bg-[#0E1114] px-3 py-1.5 text-xs font-medium text-[#C5CCD4] transition-colors hover:border-white/20 hover:text-[#F2EEE6] whitespace-nowrap"
                    >
                      {block.enabled ? 'Pause' : 'Enable'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteBlock(block.id)}
                      aria-label={`Delete ${block.label}`}
                      className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 bg-[#0E1114] text-[#8C95A2] transition-colors hover:border-rose-500/40 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
