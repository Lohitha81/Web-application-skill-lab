import React, { useState } from 'react';
import { BookOpen, Check, Plus, Trash2 } from 'lucide-react';
import { OfflineActivity } from '../types/detox';

interface OfflineRitualsPanelProps {
  activities: OfflineActivity[];
  selectedActivityId?: string;
  onSelectActivity: (id: string) => void;
  onAddActivity: (activity: OfflineActivity) => void;
  onDeleteActivity: (id: string) => void;
}

export const OfflineRitualsPanel: React.FC<OfflineRitualsPanelProps> = ({
  activities,
  selectedActivityId,
  onSelectActivity,
  onAddActivity,
  onDeleteActivity,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [durationLabel, setDurationLabel] = useState('20 min');
  const [category, setCategory] = useState<OfflineActivity['category']>('Rest');
  const [description, setDescription] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const item: OfflineActivity = {
      id: `act-${Date.now().toString(36)}`,
      title: title.trim(),
      durationLabel: durationLabel.trim() || '20 min',
      category,
      description:
        description.trim() || 'Screen-free evening practice to slow down before sleep.',
      custom: true,
    };
    onAddActivity(item);
    onSelectActivity(item.id);
    setTitle('');
    setDescription('');
    setShowAddForm(false);
  };

  return (
    <section aria-labelledby="rituals-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <h2 id="rituals-heading" className="font-display text-2xl font-medium text-[#F2EEE6]">
            Screen-Free Rituals for Tonight
          </h2>
          <p className="mt-1 text-sm text-[#9BA3AE]">
            Pick one offline anchor before locking away your screen.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#151920] px-3.5 py-2 text-xs font-medium text-[#E6E2DA] transition-colors hover:border-white/20 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {showAddForm ? 'Cancel' : 'Add Custom Ritual'}
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="grid gap-4 rounded-2xl border border-white/10 bg-[#151920] p-5 sm:grid-cols-2"
        >
          <div>
            <label htmlFor="ritual-title" className="block text-xs font-medium text-[#B4BCC6]">
              Activity Title
            </label>
            <input
              id="ritual-title"
              type="text"
              required
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Acoustic guitar practice"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ritual-duration" className="block text-xs font-medium text-[#B4BCC6]">
                Duration
              </label>
              <input
                id="ritual-duration"
                type="text"
                maxLength={24}
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder="20 min"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ritual-category" className="block text-xs font-medium text-[#B4BCC6]">
                Category
              </label>
              <select
                id="ritual-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as OfflineActivity['category'])}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
              >
                <option value="Rest">Rest</option>
                <option value="Movement">Movement</option>
                <option value="Reflection">Reflection</option>
                <option value="Craft">Craft</option>
              </select>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="ritual-desc" className="block text-xs font-medium text-[#B4BCC6]">
              Brief Note
            </label>
            <input
              id="ritual-desc"
              type="text"
              maxLength={140}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional reminder of how you want to spend this quiet window"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-[#C9A46B] px-5 py-2 text-sm font-medium text-[#0E1114] hover:bg-[#D6B57F]"
            >
              Save Ritual
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {activities.map((activity) => {
          const isSelected = selectedActivityId === activity.id;
          const hasImage = activity.image && !failedImages[activity.id];
          return (
            <div
              key={activity.id}
              className={`group flex flex-col justify-between overflow-hidden rounded-2xl border transition-colors ${
                isSelected
                  ? 'border-[#C9A46B]/70 bg-[#1B2028]'
                  : 'border-white/[0.08] bg-[#151920] hover:border-white/20'
              }`}
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#101419]">
                  {hasImage ? (
                    <img
                      src={activity.image}
                      alt={activity.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [activity.id]: true }))
                      }
                      className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#171C24] via-[#12161C] to-[#0E1114] p-4 text-center">
                      <BookOpen className="h-6 w-6 text-[#7C9A8E]" aria-hidden="true" />
                      <span className="mt-2 text-xs font-medium text-[#9BA3AE]">
                        {activity.category}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <p className="text-xs text-[#9BA3AE]">
                    <span>{activity.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{activity.durationLabel}</span>
                  </p>
                  <h3 className="mt-1.5 text-base font-medium text-[#F2EEE6]">
                    {activity.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9BA3AE]">
                    {activity.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSelectActivity(activity.id)}
                  className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#C9A46B] text-[#0E1114]'
                      : 'bg-[#0E1114] text-[#D7DCE2] hover:bg-[#1E242D]'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  {isSelected ? 'Selected for Tonight' : 'Choose Ritual'}
                </button>

                {activity.custom && (
                  <button
                    type="button"
                    onClick={() => onDeleteActivity(activity.id)}
                    aria-label={`Remove ${activity.title}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 bg-[#0E1114] text-[#8C95A2] hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
