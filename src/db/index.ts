import {open} from '@op-engineering/op-sqlite';

export type Expense = {
  id: number;
  amountPaise: number;
  title: string;
  source: 'SMS' | 'MANUAL';
  occurredAt: number;
};

export type ExpenseDetail = Expense & {rawSms: string | null; sender: string | null};

const db = open({name: 'kharcha.db'});

// Different op-sqlite versions return rows in slightly different shapes
function rowsOf(res: unknown): Record<string, unknown>[] {
  const rows = (res as {rows?: unknown}).rows as any;
  return Array.isArray(rows) ? rows : rows?._array ?? [];
}

function toExpense(r: Record<string, unknown>): Expense {
  return {
    id: Number(r.id),
    amountPaise: Number(r.amount_paise),
    title: String(r.title),
    source: r.source === 'SMS' ? 'SMS' : 'MANUAL',
    occurredAt: Number(r.occurred_at),
  };
}

async function addColumnIfMissing(table: string, column: string, definition: string): Promise<void> {
  try {
    await db.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  } catch {
    // the column already exists
  }
}

export async function initDb(): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount_paise INTEGER NOT NULL,
      title TEXT NOT NULL,
      source TEXT NOT NULL,
      occurred_at INTEGER NOT NULL,
      sms_hash TEXT UNIQUE
    )
  `);
  await db.execute('CREATE INDEX IF NOT EXISTS idx_expenses_time ON expenses(occurred_at)');
  await db.execute('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  // SMS expenses the user deleted, so a later scan never adds them back
  await db.execute('CREATE TABLE IF NOT EXISTS ignored_sms (sms_hash TEXT PRIMARY KEY)');
  await addColumnIfMissing('expenses', 'raw_sms', 'TEXT');
  await addColumnIfMissing('expenses', 'sender', 'TEXT');
}

type NewExpense = {
  amountPaise: number;
  title: string;
  source: 'SMS' | 'MANUAL';
  occurredAt: number;
  smsHash?: string;
  rawSms?: string;
  sender?: string;
};

// The same SMS (same hash) is never saved twice. If it already exists, we only fill in
// the original text and sender when they are missing. Deleted SMS expenses are skipped.
export async function addExpense(e: NewExpense): Promise<void> {
  const hash = e.smsHash ?? null;
  await db.execute(
    `INSERT INTO expenses (amount_paise, title, source, occurred_at, sms_hash, raw_sms, sender)
     SELECT ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM ignored_sms WHERE sms_hash = ?)
     ON CONFLICT(sms_hash) DO UPDATE SET
       raw_sms = COALESCE(raw_sms, excluded.raw_sms),
       sender = COALESCE(sender, excluded.sender)`,
    [e.amountPaise, e.title.trim(), e.source, e.occurredAt, hash, e.rawSms ?? null, e.sender ?? null, hash],
  );
}

export async function updateExpense(id: number, changes: {title: string; occurredAt: number}): Promise<void> {
  await db.execute('UPDATE expenses SET title = ?, occurred_at = ? WHERE id = ?', [
    changes.title.trim(),
    changes.occurredAt,
    id,
  ]);
}

export async function deleteExpense(id: number): Promise<void> {
  await db.execute(
    'INSERT OR IGNORE INTO ignored_sms (sms_hash) SELECT sms_hash FROM expenses WHERE id = ? AND sms_hash IS NOT NULL',
    [id],
  );
  await db.execute('DELETE FROM expenses WHERE id = ?', [id]);
}

export async function getExpense(id: number): Promise<ExpenseDetail | null> {
  const res = await db.execute(
    'SELECT id, amount_paise, title, source, occurred_at, raw_sms, sender FROM expenses WHERE id = ?',
    [id],
  );
  const row = rowsOf(res)[0];
  if (!row) return null;
  return {
    ...toExpense(row),
    rawSms: row.raw_sms == null ? null : String(row.raw_sms),
    sender: row.sender == null ? null : String(row.sender),
  };
}

function monthRange(year: number, month: number): [number, number] {
  return [new Date(year, month, 1).getTime(), new Date(year, month + 1, 1).getTime()];
}

export async function listByMonth(year: number, month: number): Promise<Expense[]> {
  const [start, end] = monthRange(year, month);
  const res = await db.execute(
    'SELECT id, amount_paise, title, source, occurred_at FROM expenses WHERE occurred_at >= ? AND occurred_at < ? ORDER BY occurred_at DESC',
    [start, end],
  );
  return rowsOf(res).map(toExpense);
}

export async function sumByMonth(year: number, month: number): Promise<number> {
  const [start, end] = monthRange(year, month);
  const res = await db.execute(
    'SELECT COALESCE(SUM(amount_paise), 0) AS total FROM expenses WHERE occurred_at >= ? AND occurred_at < ?',
    [start, end],
  );
  return Number(rowsOf(res)[0]?.total ?? 0);
}

export async function statsBetween(start: number, end: number): Promise<{total: number; count: number}> {
  const res = await db.execute(
    'SELECT COALESCE(SUM(amount_paise), 0) AS total, COUNT(*) AS count FROM expenses WHERE occurred_at >= ? AND occurred_at < ?',
    [start, end],
  );
  const row = rowsOf(res)[0];
  return {total: Number(row?.total ?? 0), count: Number(row?.count ?? 0)};
}

export async function getSetting(key: string): Promise<string | null> {
  const res = await db.execute('SELECT value FROM settings WHERE key = ?', [key]);
  const row = rowsOf(res)[0];
  return row ? String(row.value) : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.execute('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
}
export async function deleteAllExpenses(): Promise<void> {
  await db.execute('DELETE FROM expenses');
  await db.execute('DELETE FROM ignored_sms');
}