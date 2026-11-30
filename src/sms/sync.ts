import { PermissionsAndroid } from 'react-native';
import { addExpense, getSetting, setSetting } from '../db';
import { parseSms } from './parser';
import { readSmsSince } from './reader';

const LAST_SCAN_KEY = 'last_sms_scan_ts';
const VERSION_KEY = 'sms_parser_version';
// Change this number whenever the parser changes, so this month is read again once
const PARSER_VERSION = '3';
const OVERLAP_MS = 60_000;

let running = false;

// small stable hash so the same message is never saved twice
function hash(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

function startOfMonth(): number {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

// First run (or a new parser version) reads this month's messages. After that, only new ones.
export async function syncSms(): Promise<void> {
  if (running) return;
  running = true;
  try {
    const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS);
    if (!granted) return;

    const startedAt = Date.now();
    const sameVersion = (await getSetting(VERSION_KEY)) === PARSER_VERSION;
    const last = sameVersion ? Number((await getSetting(LAST_SCAN_KEY)) ?? 0) : 0;
    const since = last > 0 ? last - OVERLAP_MS : startOfMonth();

    const messages = await readSmsSince(since);
    for (const sms of messages.reverse()) {
      const parsed = parseSms(sms.address, sms.body);
      if (!parsed) continue;
       await addExpense({
        amountPaise: parsed.amountPaise,
        title: parsed.merchant,
        source: 'SMS',
        occurredAt: sms.date,
        smsHash: `${sms.date}-${hash(sms.address + sms.body)}`,
        rawSms: sms.body,
        sender: sms.address,
      });
    }
    await setSetting(LAST_SCAN_KEY, String(startedAt));
    await setSetting(VERSION_KEY, PARSER_VERSION);
  } catch (e) {
    console.warn('SMS sync failed', e);
  } finally {
    running = false;
  }
}
// Used by the "Read messages again" button in Settings
export async function rescanThisMonth(): Promise<void> {
  await setSetting(LAST_SCAN_KEY, '0');
  await syncSms();
}