import { DetoxBlock } from '../types/detox';
import { computeBlockDurationMinutes } from './time';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsLocalDateTime(date: Date): string {
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}${pad2(date.getMinutes())}00`
  );
}

const ICS_DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

export function generateDetoxICS(blocks: DetoxBlock[], timezone: string): string {
  const enabledBlocks = blocks.filter((b) => b.enabled && b.syncToCalendar);
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Digital Detox Scheduler//Offline Calm Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Digital Detox Schedule',
    `X-WR-TIMEZONE:${timezone}`,
  ];

  const today = new Date();

  for (const block of enabledBlocks) {
    const [sh, sm] = block.startTime.split(':').map(Number);
    if (Number.isNaN(sh) || Number.isNaN(sm)) continue;
    const durationMin = computeBlockDurationMinutes(block.startTime, block.endTime);

    let startDate: Date;
    if (block.recurrence === 'once' && block.oneTimeDate) {
      const [y, m, d] = block.oneTimeDate.split('-').map(Number);
      startDate = new Date(y, m - 1, d, sh, sm, 0);
    } else {
      startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), sh, sm, 0);
    }
    const endDate = new Date(startDate.getTime() + durationMin * 60_000);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:detox-${block.id}@digitaldetox.local`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(`DTSTART;TZID=${timezone}:${formatIcsLocalDateTime(startDate)}`);
    lines.push(`DTEND;TZID=${timezone}:${formatIcsLocalDateTime(endDate)}`);
    lines.push(`SUMMARY:[Detox] ${block.label}`);
    lines.push(`DESCRIPTION:Scheduled screen-free block (${block.category}). Marked Busy automatically.`);
    lines.push('TRANSP:OPAQUE');
    lines.push('STATUS:CONFIRMED');

    if (block.recurrence !== 'once') {
      if (block.recurrence === 'daily') {
        lines.push('RRULE:FREQ=DAILY');
      } else {
        const days = block.daysOfWeek.length > 0 ? block.daysOfWeek : [0, 1, 2, 3, 4, 5, 6];
        const byDay = days.map((d) => ICS_DAY_CODES[d]).join(',');
        lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${byDay}`);
      }
    }

    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:-PT15M');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:Your ${block.label} detox starts in 15 minutes — wrap up your tasks.`);
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/calendar;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Pure TypeScript uncompressed ZIP archive builder for the Browser Extension Companion
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createZipBlob(files: { name: string; content: string }[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const allParts = [...localParts, ...centralParts, eocd];
  const totalLen = allParts.reduce((sum, part) => sum + part.byteLength, 0);
  const mergedBuffer = new ArrayBuffer(totalLen);
  const mergedView = new Uint8Array(mergedBuffer);
  let writeOffset = 0;
  for (const part of allParts) {
    mergedView.set(part, writeOffset);
    writeOffset += part.byteLength;
  }

  return new Blob([mergedBuffer], { type: 'application/zip' });
}

export function downloadBrowserExtensionBundle(blockedDomains: string[], blocks: DetoxBlock[]) {
  const scheduleSummary = blocks
    .filter((b) => b.enabled)
    .map((b) => ({
      label: b.label,
      startTime: b.startTime,
      endTime: b.endTime,
      daysOfWeek: b.daysOfWeek,
    }));

  const manifest = {
    manifest_version: 3,
    name: 'Digital Detox Companion',
    version: '1.0.0',
    description: 'Blocks distracting websites during your scheduled Digital Detox windows.',
    permissions: ['declarativeNetRequest', 'storage', 'alarms'],
    host_permissions: ['<all_urls>'],
    background: {
      service_worker: 'background.js',
    },
    action: {
      default_popup: 'popup.html',
    },
  };

  const backgroundJs = `const BLOCKED_DOMAINS = ${JSON.stringify(blockedDomains, null, 2)};
const SCHEDULES = ${JSON.stringify(scheduleSummary, null, 2)};

function isCurrentlyInDetox() {
  const now = new Date();
  const day = now.getDay();
  const currentMin = now.getHours() * 60 + now.getMinutes();
  return SCHEDULES.some((s) => {
    const [sh, sm] = s.startTime.split(':').map(Number);
    const [eh, em] = s.endTime.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (endMin <= startMin) {
      return currentMin >= startMin || currentMin < endMin;
    }
    return (!s.daysOfWeek.length || s.daysOfWeek.includes(day)) && currentMin >= startMin && currentMin < endMin;
  });
}

async function syncBlockingRules() {
  const active = isCurrentlyInDetox();
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.map((r) => r.id);
  const addRules = active
    ? BLOCKED_DOMAINS.map((domain, idx) => ({
        id: idx + 1,
        priority: 1,
        action: { type: 'redirect', redirect: { extensionPath: '/blocked.html' } },
        condition: { urlFilter: '||' + domain, resourceTypes: ['main_frame'] },
      }))
    : [];
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('detoxCheck', { periodInMinutes: 1 });
  syncBlockingRules();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'detoxCheck') syncBlockingRules();
});
`;

  const blockedHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Time to Unplug — Digital Detox</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0E1114; color: #E6E2DA; font-family: system-ui, sans-serif; text-align: center; padding: 2rem; }
    main { max-width: 460px; }
    h1 { font-weight: 500; font-size: 1.75rem; margin-bottom: 0.75rem; color: #C9A46B; }
    p { color: #9BA3AE; line-height: 1.6; }
  </style>
</head>
<body>
  <main>
    <h1>Your evening detox is active.</h1>
    <p>This site is paused during your scheduled offline window. Step away from the screen and enjoy your evening ritual.</p>
  </main>
</body>
</html>`;

  const popupHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { width: 260px; padding: 14px; background: #0E1114; color: #E6E2DA; font-family: system-ui, sans-serif; margin: 0; }
    h2 { font-size: 14px; margin: 0 0 8px; color: #C9A46B; }
    p { font-size: 12px; color: #9BA3AE; margin: 0 0 8px; line-height: 1.4; }
    ul { margin: 0; padding-left: 16px; font-size: 12px; color: #E6E2DA; }
  </style>
</head>
<body>
  <h2>Digital Detox Companion</h2>
  <p>Configured schedules: ${scheduleSummary.length} active window(s)</p>
  <p>Blocked sites (${blockedDomains.length}):</p>
  <ul>${blockedDomains.map((d) => `<li>${d}</li>`).join('')}</ul>
</body>
</html>`;

  const readme = `Digital Detox Companion Extension (Chrome / Edge / Brave / Firefox)
=================================================================
1. Unzip this folder.
2. Open chrome://extensions in Chrome (or about:debugging in Firefox).
3. Enable "Developer mode" (top-right).
4. Click "Load unpacked" and select the unzipped folder.
5. Your scheduled detox windows and blocked domains (${blockedDomains.join(', ')}) will automatically redirect during detox hours.
`;

  const zipBlob = createZipBlob([
    { name: 'manifest.json', content: JSON.stringify(manifest, null, 2) },
    { name: 'background.js', content: backgroundJs },
    { name: 'blocked.html', content: blockedHtml },
    { name: 'popup.html', content: popupHtml },
    { name: 'README.txt', content: readme },
  ]);

  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'digital-detox-extension.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const freqs = [392.0, 587.33]; // G4 + D5 warm fifth
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 1.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 1.7);
    });
  } catch {
    // Ignore audio context restrictions if not user-initiated
  }
}
