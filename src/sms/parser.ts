export type ParsedSms = {
  amountPaise: number;
  merchant: string;
};

// Words that mean money left the account
// Words that mean money left the account ("Dr. from A/C" is how Bank of Baroda writes it)
const DEBIT =
  /\b(?:debited|spent|purchase|withdrawn|charged)\b|\b(?:sent|paid)\s+(?:rs\.?|inr|₹)|\bdr\.?\s+from\s+a\/?c|\bdebit\s+(?:of\s+)?(?:rs\.?|inr|₹)/i;
// Messages we never want, even if they mention a debit
const REJECT = new RegExp(
  [
    '\\botp\\b',
    'one[- ]?time password',
    '\\b(?:failed|declined|unsuccessful|insufficient|not processed)\\b',
    '\\b(?:will|to) be (?:debited|charged)\\b',
    '\\b(?:is|are) due\\b',
    '\\bdue on\\b',
    '\\brefund(?:ed)?\\b',
    '\\breversed\\b',
    '\\bcollect request\\b',
    '\\bpayment request\\b',
    '\\brequested\\b',
  ].join('|'),
  'i',
);

const AMOUNT_WITH_SYMBOL = /(?:\brs\.?|\binr|₹)\s*(\d[\d,]*(?:\.\d{1,2})?)/gi;
// SBI style: "debited by 85.0" (no Rs)
const AMOUNT_AFTER_VERB = /\b(?:debited|paid|sent|spent|withdrawn)\s+(?:by|for|of|with)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i;
// Money that is a balance or limit, not the spend
const BALANCE_WORDS = /(?:bal|avl|avbl|available|limit|outstanding)[^\d]{0,12}$/i;

const VPA = /([a-z0-9._-]{2,})@([a-z][a-z0-9]+)/gi;
const UPI_SLASH = /\bUPI\/(?:P2M|P2A|P2P)\/\d+\/([^\s/.]+)/i;
const NAME_AFTER = /\b(?:trf to|paid to|sent to|towards|info[:\s-]+|at|to)\s+(?=([A-Za-z][^\n]{1,60}))/gi;
const NAME_STOP =
  /\b(?:on|ref|refno|reference|upi|via|using|from|avl|avbl|bal|balance|if|call|not|dated|date|txn|utr|for|is|was|has|with)\b|[,;(:]|\.(?:\s|$)|\s-\s/i;
const BAD_NAME_START = /^(?:a\/?c|acct|account|vpa|your|the|bank|card|rs|inr|\d)/i;

function titleCase(text: string): string {
  return text.replace(/\S+/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

function tidy(text: string): string {
  const clean = text.replace(/\s+/g, ' ').replace(/^[\s.\-*]+|[\s.\-*]+$/g, '');
  const single = clean === clean.toUpperCase() || clean === clean.toLowerCase();
  return (single ? titleCase(clean) : clean).slice(0, 40);
}

function findAmountPaise(text: string): number | null {
  for (const m of text.matchAll(AMOUNT_WITH_SYMBOL)) {
    const before = text.slice(Math.max(0, (m.index ?? 0) - 20), m.index ?? 0);
    if (BALANCE_WORDS.test(before)) continue;
    const rupees = parseFloat(m[1].replace(/,/g, ''));
    if (rupees > 0 && rupees < 10_000_000) return Math.round(rupees * 100);
  }
  const fallback = AMOUNT_AFTER_VERB.exec(text);
  if (fallback) {
    const rupees = parseFloat(fallback[1].replace(/,/g, ''));
    if (rupees > 0 && rupees < 10_000_000) return Math.round(rupees * 100);
  }
  return null;
}

function merchantFromVpa(text: string): string | null {
  for (const m of text.matchAll(VPA)) {
    const end = (m.index ?? 0) + m[0].length;
    if (/^\.[a-z]/i.test(text.slice(end))) continue; // an email like care@bank.com
    const local = m[1];
    if ((local.match(/\d/g) ?? []).length >= 6) continue; // phone number or QR id
    const name = tidy(local.replace(/[._-]+/g, ' ').replace(/\d+/g, ''));
    if (name.length >= 2) return name;
  }
  return null;
}

function merchantFromWords(text: string): string | null {
  for (const m of text.matchAll(NAME_AFTER)) {
    const chunk = m[1].split(NAME_STOP)[0];
    const name = tidy(chunk);
    if (name.length >= 2 && !BAD_NAME_START.test(name)) return name;
  }
  return null;
}

function findMerchant(text: string): string {
  if (/\bwithdr/i.test(text)) return 'ATM withdrawal';
  const slash = UPI_SLASH.exec(text);
  if (slash) return tidy(slash[1]);
  return merchantFromVpa(text) ?? merchantFromWords(text) ?? (/\bupi\b/i.test(text) ? 'UPI payment' : 'Bank debit');
}

// Returns null for anything that is not a real spend
export function parseSms(address: string, body: string): ParsedSms | null {
  // bank senders look like "VM-HDFCBK"; plain phone numbers are people, not banks
  if (!/[a-z]/i.test(address)) return null;

  const text = body.replace(/\s+/g, ' ').trim();
  if (!DEBIT.test(text) || REJECT.test(text)) return null;

  const amountPaise = findAmountPaise(text);
  if (amountPaise === null) return null;

  return { amountPaise, merchant: findMerchant(text) };
}