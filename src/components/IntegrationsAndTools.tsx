import React, { useState } from 'react';
import {
  Bell,
  CalendarCheck2,
  Download,
  Globe,
  Plus,
  Send,
  Shield,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { AccountabilityPartner, DetoxBlock, UserProfile } from '../types/detox';
import {
  downloadBrowserExtensionBundle,
  downloadTextFile,
  generateDetoxICS,
  playGentleChime,
} from '../utils/icsAndExtension';
import { getTimezoneOptions } from '../utils/time';
import { PWAInstallButton } from './PWAInstallButton';

interface IntegrationsAndToolsProps {
  profile: UserProfile;
  blocks: DetoxBlock[];
  partners: AccountabilityPartner[];
  blockedDomains: string[];
  lastIcsExportAt?: string;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onOpenAuthModal: () => void;
  onAddPartner: (partner: AccountabilityPartner) => void;
  onRemovePartner: (id: string) => void;
  onUpdateBlockedDomains: (domains: string[]) => void;
  onMarkIcsExported: () => void;
}

export const IntegrationsAndTools: React.FC<IntegrationsAndToolsProps> = ({
  profile,
  blocks,
  partners,
  blockedDomains,
  lastIcsExportAt,
  onUpdateProfile,
  onOpenAuthModal,
  onAddPartner,
  onRemovePartner,
  onUpdateBlockedDomains,
  onMarkIcsExported,
}) => {
  const [partnerName, setPartnerName] = useState('');
  const [partnerContact, setPartnerContact] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [notificationFeedback, setNotificationFeedback] = useState<string | null>(null);
  const [extensionFeedback, setExtensionFeedback] = useState<string | null>(null);

  const timezoneOptions = getTimezoneOptions(profile.timezone);
  const syncedBlocksCount = blocks.filter((b) => b.enabled && b.syncToCalendar).length;

  const handleEnableBrowserAlerts = async () => {
    if (!('Notification' in window)) {
      setNotificationFeedback('This browser does not support Web Notifications.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      onUpdateProfile({ pushAlertsEnabled: true });
      playGentleChime();
      new Notification('Evening Detox Alerts Ready', {
        body: `You will receive a calm reminder ${profile.reminderLeadMinutes} minutes before each scheduled detox.`,
      });
      setNotificationFeedback('Browser notifications enabled.');
    } else {
      onUpdateProfile({ pushAlertsEnabled: false });
      setNotificationFeedback('Notification permission was dismissed or blocked in browser settings.');
    }
  };

  const handleTestReminder = () => {
    playGentleChime();
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Your detox starts in 15 minutes', {
        body: 'Wrap up open tabs, dim bright screens, and pick tonight’s offline ritual.',
      });
      setNotificationFeedback('Test reminder notification sent.');
    } else {
      setNotificationFeedback('Played evening chime. Enable browser alerts above for desktop/mobile banners.');
    }
  };

  const handleExportICS = () => {
    const ics = generateDetoxICS(blocks, profile.timezone);
    downloadTextFile('digital-detox-schedule.ics', ics, 'text/calendar;charset=utf-8');
    onMarkIcsExported();
  };

  const handleAddPartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim() || !partnerContact.trim()) return;
    onAddPartner({
      id: `prt-${Date.now().toString(36)}`,
      name: partnerName.trim(),
      contact: partnerContact.trim(),
      notifyOnEarlyExit: true,
      addedAt: new Date().toISOString(),
    });
    setPartnerName('');
    setPartnerContact('');
  };

  const handleInvitePartner = (partner: AccountabilityPartner) => {
    const subject = encodeURIComponent('Be my Digital Detox accountability partner');
    const body = encodeURIComponent(
      `Hi ${partner.name},\n\nI am building an evening digital detox routine (${blocks.filter((b) => b.enabled).length} scheduled blocks in ${profile.timezone}). I added you as my accountability partner in case I step back online early.`
    );
    if (partner.contact.includes('@')) {
      window.location.href = `mailto:${partner.contact}?subject=${subject}&body=${body}`;
    } else if (navigator.share) {
      navigator.share({ title: 'Digital Detox Partner', text: decodeURIComponent(body) }).catch(() => {});
    }
  };

  const handleAddDomain = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    if (!cleaned || blockedDomains.includes(cleaned)) return;
    onUpdateBlockedDomains([...blockedDomains, cleaned]);
    setNewDomain('');
  };

  const handleDownloadExtension = () => {
    downloadBrowserExtensionBundle(blockedDomains, blocks);
    setExtensionFeedback(
      'Downloaded digital-detox-extension.zip. Unzip and load unpacked in chrome://extensions or about:debugging.'
    );
  };

  return (
    <section aria-labelledby="tools-heading" className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <h2 id="tools-heading" className="font-display text-2xl font-medium text-[#F2EEE6]">
            Reminders, Calendar Sync &amp; Extension
          </h2>
          <p className="mt-1 text-sm text-[#9BA3AE]">
            Configure pre-detox alerts, Busy calendar exports, browser blocking, and accountability.
          </p>
        </div>
        <PWAInstallButton />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile & Timezone */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-[#C9A46B]" aria-hidden="true" />
              <h3 className="font-display text-lg font-medium text-[#F2EEE6]">
                Profile &amp; Timezone
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="min-h-[40px] rounded-lg border border-white/10 bg-[#0E1114] px-3 py-1.5 text-xs font-medium text-[#E6E2DA] hover:border-white/20"
            >
              Switch / Sign In
            </button>
          </div>

          <p className="mt-3 text-xs text-[#9BA3AE]">
            Active profile: <span className="text-[#E6E2DA]">{profile.name}</span> · {profile.email}
          </p>

          <div className="mt-4">
            <label htmlFor="settings-timezone" className="block text-xs font-medium text-[#B4BCC6]">
              Scheduling Timezone
            </label>
            <div className="relative mt-1.5">
              <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8491]" />
              <select
                id="settings-timezone"
                value={profile.timezone}
                onChange={(e) => onUpdateProfile({ timezone: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] pl-9 pr-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
              >
                {timezoneOptions.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Pre-Detox & Post-Detox Reminders */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-6">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-[#C9A46B]" aria-hidden="true" />
            <h3 className="font-display text-lg font-medium text-[#F2EEE6]">
              Pre-Detox &amp; Post-Detox Alerts
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#9BA3AE]">
            Gentle cue before your window starts so you can finish messages and close tabs calmly.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="lead-time" className="block text-xs font-medium text-[#B4BCC6]">
                Reminder Lead Time
              </label>
              <select
                id="lead-time"
                value={profile.reminderLeadMinutes}
                onChange={(e) =>
                  onUpdateProfile({ reminderLeadMinutes: Number(e.target.value) })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] focus:border-[#C9A46B] focus:outline-none"
              >
                <option value={5}>5 minutes before detox</option>
                <option value={15}>15 minutes before detox</option>
                <option value={30}>30 minutes before detox</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleEnableBrowserAlerts}
                className="min-h-[44px] rounded-lg bg-[#C9A46B] px-4 py-2 text-xs font-medium text-[#0E1114] hover:bg-[#D6B57F]"
              >
                {profile.pushAlertsEnabled ? 'Browser Alerts Active' : 'Enable Browser Alerts'}
              </button>
              <button
                type="button"
                onClick={handleTestReminder}
                className="min-h-[44px] rounded-lg border border-white/10 bg-[#0E1114] px-4 py-2 text-xs font-medium text-[#E6E2DA] hover:border-white/20"
              >
                Preview Evening Chime
              </button>
            </div>

            {notificationFeedback && (
              <p className="text-xs text-[#A8C9BA]">{notificationFeedback}</p>
            )}
          </div>
        </div>

        {/* Calendar Integration (.ics Busy Sync) */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-6">
          <div className="flex items-center gap-2.5">
            <CalendarCheck2 className="h-5 w-5 text-[#7C9A8E]" aria-hidden="true" />
            <h3 className="font-display text-lg font-medium text-[#F2EEE6]">
              Calendar Busy Sync (.ics)
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#9BA3AE]">
            Export recurring detox windows as confirmed <span className="text-[#E6E2DA]">Busy</span>{' '}
            events with 15-minute reminders for Apple Calendar or Google Calendar.
          </p>

          <div className="mt-4 rounded-xl border border-white/[0.06] bg-[#0E1114] p-4 text-xs text-[#B4BCC6]">
            <p className="tabular-nums">
              Ready to export: <span className="font-medium text-[#F2EEE6]">{syncedBlocksCount}</span>{' '}
              enabled schedule block(s) in {profile.timezone}
            </p>
            {lastIcsExportAt && (
              <p className="mt-1 text-[#8C95A2]">
                Last exported {new Date(lastIcsExportAt).toLocaleString()}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleExportICS}
            disabled={syncedBlocksCount === 0}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#7C9A8E] px-4 py-2 text-xs font-medium text-[#0E1114] transition-colors hover:bg-[#8FB0A3] disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Calendar (.ics)
          </button>
        </div>

        {/* Browser Extension Companion */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-6">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-[#C9A46B]" aria-hidden="true" />
            <h3 className="font-display text-lg font-medium text-[#F2EEE6]">
              Browser Extension Companion
            </h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#9BA3AE]">
            Download a Manifest V3 extension pre-loaded with your detox hours and blocked sites for
            Chrome, Edge, Brave, or Firefox.
          </p>

          <form onSubmit={handleAddDomain} className="mt-4 flex gap-2">
            <input
              type="text"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="Add domain (e.g. news.bbc.co.uk)"
              aria-label="Add distracting domain"
              className="min-h-[44px] flex-1 rounded-lg border border-white/10 bg-[#0E1114] px-3 text-xs text-[#F2EEE6] placeholder:text-[#636C78] focus:border-[#C9A46B] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-white/10 bg-[#0E1114] px-3.5 text-xs font-medium text-[#E6E2DA] hover:border-white/20"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </form>

          <div className="mt-3 divide-y divide-white/[0.06] rounded-xl border border-white/[0.06] bg-[#0E1114]">
            {blockedDomains.map((domain) => (
              <div
                key={domain}
                className="flex items-center justify-between px-3.5 py-2 text-xs text-[#C5CCD4]"
              >
                <span className="font-mono-tabular">{domain}</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBlockedDomains(blockedDomains.filter((d) => d !== domain))
                  }
                  aria-label={`Remove ${domain}`}
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center text-[#7A8491] hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadExtension}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C9A46B] px-4 py-2 text-xs font-medium text-[#0E1114] hover:bg-[#D6B57F]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Extension Bundle (.zip)
          </button>

          {extensionFeedback && (
            <p className="mt-2.5 text-xs text-[#A8C9BA]">{extensionFeedback}</p>
          )}
        </div>
      </div>

      {/* Accountability Partners */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#151920] p-6">
        <div className="flex items-center gap-2.5">
          <Users className="h-5 w-5 text-[#7C9A8E]" aria-hidden="true" />
          <h3 className="font-display text-lg font-medium text-[#F2EEE6]">
            Accountability Partners
          </h3>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#9BA3AE]">
          Add a friend or partner who receives a check-in prompt if you cancel a detox session early.
        </p>

        <form onSubmit={handleAddPartner} className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={partnerName}
            onChange={(e) => setPartnerName(e.target.value)}
            placeholder="Partner name (e.g. Sam)"
            aria-label="Accountability partner name"
            className="min-h-[44px] rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] placeholder:text-[#636C78] focus:border-[#C9A46B] focus:outline-none"
          />
          <input
            type="text"
            required
            value={partnerContact}
            onChange={(e) => setPartnerContact(e.target.value)}
            placeholder="Email address"
            aria-label="Accountability partner email"
            className="min-h-[44px] rounded-lg border border-white/10 bg-[#0E1114] px-3 text-sm text-[#F2EEE6] placeholder:text-[#636C78] focus:border-[#C9A46B] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#252B36] px-4 py-2 text-xs font-medium text-[#F2EEE6] hover:bg-[#2F3745]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Partner
          </button>
        </form>

        {partners.length > 0 && (
          <div className="mt-4 divide-y divide-white/[0.06] rounded-xl border border-white/[0.06] bg-[#0E1114]">
            {partners.map((partner) => (
              <div
                key={partner.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-[#F2EEE6]">{partner.name}</p>
                  <p className="text-xs text-[#9BA3AE]">{partner.contact}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleInvitePartner(partner)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#C5CCD4] hover:border-white/20"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Send Invite
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemovePartner(partner.id)}
                    aria-label={`Remove ${partner.name}`}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/10 text-[#8C95A2] hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
