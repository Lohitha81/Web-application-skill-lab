import React from 'react';
import { BarChart3, CalendarClock, Moon, SlidersHorizontal } from 'lucide-react';
import { NavTab } from '../types/detox';

interface TopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onStartQuickDetox: () => void;
  hasActiveSession: boolean;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'tonight', label: 'Tonight', icon: Moon },
  { id: 'schedule', label: 'Schedule', icon: CalendarClock },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'tools', label: 'Integrations', icon: SlidersHorizontal },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  onStartQuickDetox,
  hasActiveSession,
}) => {
  return (
    <>
      <header className="border-b border-white/[0.08] bg-[#0E1114]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => onSelectTab('tonight')}
            className="font-display text-lg font-medium tracking-tight text-[#F2EEE6] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A46B] rounded"
          >
            Digital Detox
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`min-h-[40px] border-b-2 px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A46B] ${
                    isActive
                      ? 'border-[#C9A46B] text-[#F2EEE6]'
                      : 'border-transparent text-[#9BA3AE] hover:text-[#E6E2DA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onStartQuickDetox}
              className="min-h-[40px] rounded-lg bg-[#C9A46B] px-4 py-2 text-sm font-medium text-[#0E1114] transition-colors hover:bg-[#D6B57F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2EEE6] whitespace-nowrap shrink-0"
            >
              {hasActiveSession ? 'Return to Timer' : 'Start Detox'}
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 items-center border-t border-white/10 bg-[#14181E]/95 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C9A46B] ${
                isActive ? 'text-[#C9A46B]' : 'text-[#8C95A2] hover:text-[#E6E2DA]'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
