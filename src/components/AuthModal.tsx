import React, { useState } from 'react';
import { Globe, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { UserProfile } from '../types/detox';
import { detectUserTimezone, getTimezoneOptions } from '../utils/time';
import { hashPassword, loadUsers, saveUsers } from '../utils/storage';

interface AuthModalProps {
  currentUser: UserProfile;
  onClose: () => void;
  onSwitchUser: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  currentUser,
  onClose,
  onSwitchUser,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [timezone, setTimezone] = useState(currentUser.timezone || detectUserTimezone());
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const savedUsers = loadUsers();
  const timezoneOptions = getTimezoneOptions(timezone);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const passwordHash = await hashPassword(password);
      const users = loadUsers();

      if (mode === 'signup') {
        const duplicate = users.find((u) => u.email.toLowerCase() === cleanEmail);
        if (duplicate) {
          setError('An account with that email already exists on this device. Switch to Sign In.');
          return;
        }
        const created: UserProfile = {
          id: `usr-${Date.now().toString(36)}`,
          name: name.trim() || cleanEmail.split('@')[0],
          email: cleanEmail,
          passwordHash,
          timezone,
          reminderLeadMinutes: 15,
          pushAlertsEnabled: false,
          emailAlertsEnabled: true,
          createdAt: new Date().toISOString(),
        };
        saveUsers([...users, created]);
        onSwitchUser(created);
        onClose();
      } else {
        const matched = users.find((u) => u.email.toLowerCase() === cleanEmail);
        if (!matched || matched.passwordHash !== passwordHash) {
          setError('Email or password does not match any saved profile on this device.');
          return;
        }
        onSwitchUser(matched);
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#151920] p-6 text-[#E6E2DA] shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl font-medium text-[#F2EEE6]">
              Local Profile &amp; Timezone
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#9BA3AE]">
              Stored privately on this device so schedules and timers continue working offline.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#9BA3AE] hover:bg-white/5 hover:text-[#E6E2DA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-[#0E1114] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'signup'
                ? 'bg-[#222832] text-[#F2EEE6]'
                : 'text-[#9BA3AE] hover:text-[#E6E2DA]'
            }`}
          >
            Create Profile
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === 'signin'
                ? 'bg-[#222832] text-[#F2EEE6]'
                : 'text-[#9BA3AE] hover:text-[#E6E2DA]'
            }`}
          >
            Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-[#B4BCC6]">
                Display Name
              </label>
              <div className="relative mt-1.5">
                <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8491]" />
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex"
                  className="min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] pl-9 pr-3 text-sm text-[#F2EEE6] placeholder:text-[#636C78] focus:border-[#C9A46B] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="profile-email" className="block text-xs font-medium text-[#B4BCC6]">
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8491]" />
              <input
                id="profile-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] pl-9 pr-3 text-sm text-[#F2EEE6] placeholder:text-[#636C78] focus:border-[#C9A46B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-password" className="block text-xs font-medium text-[#B4BCC6]">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8491]" />
              <input
                id="profile-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="min-h-[44px] w-full rounded-lg border border-white/10 bg-[#0E1114] pl-9 pr-3 text-sm text-[#F2EEE6] placeholder:text-[#636C78] focus:border-[#C9A46B] focus:outline-none"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label htmlFor="profile-timezone" className="block text-xs font-medium text-[#B4BCC6]">
                Timezone (Auto-detected)
              </label>
              <div className="relative mt-1.5">
                <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8491]" />
                <select
                  id="profile-timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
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
          )}

          {error && (
            <p role="alert" className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-lg bg-[#C9A46B] px-4 py-2.5 text-sm font-medium text-[#0E1114] transition-colors hover:bg-[#D6B57F] disabled:opacity-50"
          >
            {submitting
              ? 'Saving...'
              : mode === 'signup'
                ? 'Create Local Profile'
                : 'Sign In to Profile'}
          </button>
        </form>

        {savedUsers.length > 0 && (
          <div className="mt-6 border-t border-white/[0.08] pt-4">
            <p className="text-xs font-medium text-[#9BA3AE]">Saved profiles on this device</p>
            <div className="mt-2.5 space-y-2">
              {savedUsers.map((u) => {
                const isCurrent = u.id === currentUser.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      onSwitchUser(u);
                      onClose();
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      isCurrent
                        ? 'border-[#C9A46B]/50 bg-[#C9A46B]/10 text-[#F2EEE6]'
                        : 'border-white/[0.08] bg-[#0E1114] text-[#B4BCC6] hover:border-white/20'
                    }`}
                  >
                    <span className="truncate font-medium">
                      {u.name} · {u.email}
                    </span>
                    <span className="ml-2 shrink-0 text-[#9BA3AE]">
                      {isCurrent ? 'Active' : 'Switch'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
