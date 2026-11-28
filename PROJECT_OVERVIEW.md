# Kharcha: Project Overview

Last updated: 27 Nov 2026

Give this file to any AI assistant (or read it yourself) to get the full picture of the project without re-explaining the code.

---

## 1. What is Kharcha?

A very simple, **fully offline** personal expense tracker for **Android**, built with **React Native CLI** (not Expo) and **TypeScript**.

Goal: see how much money was spent in a month. Expenses come from two places:

1. **Manual entry**: the user types an amount and where they spent it.
2. **Bank/UPI SMS** (not built yet): the app reads transaction messages and adds them automatically.

The user wants it **simple**: few screens, no complex features. More features come later.

### Hard rules
- **No internet.** No network calls, no analytics, no cloud. Everything stays on the phone.
- **Data lives in the phone's built-in SQLite** database (through the `op-sqlite` library).
- **Money is stored as integer paise** (₹349.50 = `34950`), never as floats. Shown with Indian digit grouping (₹1,24,500) using `formatINR`.
- **No hardcoded colours in screens.** Colours come from the theme (dark and light).
- Keep the code simple and readable. Small files, clear names, no over-engineering.
- Target: personal use, installed by USB/APK. `READ_SMS` is restricted on Google Play, so this is not meant for the Play Store.

---

## 2. Current status

### Done
- Project setup, navigation (2 screens)
- SQLite database: expenses table, settings table
- **Home screen**: greeting, month switcher, monthly total, budget progress, Today / This Week / Daily Avg tiles, SMS permission banner, expense list grouped by day, delete by long-press
- **Add Expense screen**: custom number keypad, note box (120 characters), quick-note chips, date picker, validation, save
- Dark and light theme with a toggle, saved in the database
- Own SVG logo shown in the top bar
- Monthly budget (set by tapping the card, saved in the database)

### Not done yet (planned)
- **SMS reading** (the main missing feature):
  - Runtime permission flow (the banner already asks for `READ_SMS` and `RECEIVE_SMS`, but nothing reads messages yet)
  - Small Kotlin native module to read the inbox
  - SMS parser (amount, merchant, only debit/spend messages, skip OTP/credit/promo)
  - Scan on app open + broadcast receiver for new SMS
  - Dedupe using `sms_hash` (column already exists)
  - "Needs Review" banner from the design
- Launcher icon (use Android Studio: New → Image Asset)
- Custom font (the design uses Inter / DM Sans; the app uses the phone's default font)
- Categories, insights, settings screen, export (not needed right now)

---

## 3. Tech stack and libraries

| Library | What it is used for |
|---|---|
| `react-native` (CLI, TypeScript) | The app itself |
| `@react-navigation/native`, `@react-navigation/native-stack` | Moving between Home and Add screens |
| `react-native-screens`, `react-native-safe-area-context` | Required by navigation, and keeps content away from the status bar and bottom buttons |
| `@op-engineering/op-sqlite` | Phone's built-in SQLite database |
| `react-native-svg` | Draws SVG (the logo) |
| `react-native-svg-transformer` (dev) | Lets us `import Logo from './logo.svg'` as a component |
| `lucide-react-native` | Thin-line icons |
| `@react-native-community/datetimepicker` | Date picker on the Add screen |

---

## 4. Files in the project (16 files we created or edited)

We wrote **13 files inside `src/`**, plus **2 in the project root** and **1 Android file**.

### Project root (2)

| File | What it does |
|---|---|
| `App.tsx` | App entry point. Opens the database, loads the saved theme, wraps everything in `SafeAreaProvider` + `ThemeProvider`, and sets up the 2-screen stack (Home, Add). Shows a loading spinner until the database is ready. |
| `metro.config.js` | Metro bundler config. Makes `.svg` files importable as components (needed for the logo). After changing it, run `npx react-native start --reset-cache`. |

### Android (1)

| File | What it does |
|---|---|
| `android/app/src/main/AndroidManifest.xml` | We added `READ_SMS` and `RECEIVE_SMS` permissions here. The Kotlin SMS module and receiver will also be registered here later. |

### `src/theme/` (2)

| File | What it does |
|---|---|
| `src/theme/index.ts` | `darkColors` and `lightColors` palettes, plus `spacing`, `radius` and `type` (text styles). Exports the `Colors` type. |
| `src/theme/ThemeContext.tsx` | `ThemeProvider` and the `useTheme()` hook. Gives screens `{mode, colors, toggle}`. `toggle()` switches dark/light and saves the choice in the database. |

### `src/db/` (1)

| File | What it does |
|---|---|
| `src/db/index.ts` | The whole database layer. Opens `kharcha.db`, creates tables, and exports all queries. See section 5. |

### `src/screens/` (2)

| File | What it does |
|---|---|
| `src/screens/HomeScreen.tsx` | Main screen. App bar (logo + theme toggle), greeting, month switcher (cannot go to the future), hero card with monthly total and budget progress bar, Today / This Week / Daily Avg tiles, SMS permission banner, expense list grouped by day with daily totals, "+" button. Long-press a row to delete. Reloads data every time the screen gets focus. |
| `src/screens/AddExpenseScreen.tsx` | Add a manual expense. Big amount display with blinking caret, custom on-screen keypad (max 8 characters, 2 decimals), "Where did you spend?" note (max 120 characters), quick-note chips (Breakfast, Lunch, Dinner, Chai, Groceries), date row (native picker, no future dates), Save. The keypad hides while the note keyboard is open. Validates that amount > 0 and the note is not empty. |

### `src/components/` (2)

| File | What it does |
|---|---|
| `src/components/TransactionRow.tsx` | One expense row: icon, title, time, `SMS`/`Manual` tag, amount shown as `-₹349` in red. Long-press calls `onLongPress`. |
| `src/components/BudgetModal.tsx` | Small popup to set, change or remove the monthly budget. |

### `src/utils/` (3)

| File | What it does |
|---|---|
| `src/utils/format.ts` | `formatINR(paise)` (Indian grouping), `formatTime`, `monthTitle`, `dayLabel` ("Today, 24 Nov" / "Yesterday, 23 Nov" / "22 Nov"). |
| `src/utils/group.ts` | `groupByDay(items, labelOf)` groups a newest-first list into day sections, each with a total. |
| `src/utils/icons.ts` | `iconFor(title)` picks a Lucide icon from keywords in the title (swiggy → fork, uber → car, petrol → fuel, jio → tower, and so on). Falls back to a receipt icon. |

### Other `src/` files (3)

| File | What it does |
|---|---|
| `src/navigation.ts` | `RootStackParamList` type: `Home` and `Add`. |
| `src/types/svg.d.ts` | Tells TypeScript that `import X from 'file.svg'` is a React component. |
| `src/assets/kharcha_logo.svg` | The user's own logo, used in the Home app bar (no text next to it). |

### Notes on files
- `src/components/KharchaLogo.tsx` was suggested at one point but **is not used**. Delete it if it exists.
- `public/kharcha_logo.svg` was the original location. React Native does not use `public/`, so the logo was moved to `src/assets/`.
- `design/` holds the Stitch HTML screens for reference only. They are **not** part of the app.
- `src/sms/` exists but is **empty**. The SMS parser and reader will go here.

---

## 5. Database

File: `kharcha.db` (SQLite, on the phone). Created in `initDb()`.

### Table `expenses`

| Column | Type | Meaning |
|---|---|---|
| `id` | INTEGER PK AUTOINCREMENT | |
| `amount_paise` | INTEGER NOT NULL | Amount in paise |
| `title` | TEXT NOT NULL | "Where did you spend" text, or merchant name from SMS |
| `source` | TEXT NOT NULL | `'SMS'` or `'MANUAL'` |
| `occurred_at` | INTEGER NOT NULL | Epoch milliseconds |
| `sms_hash` | TEXT UNIQUE | Dedupe key so the same SMS is never added twice (`INSERT OR IGNORE`) |

Index: `idx_expenses_time` on `occurred_at`.

### Table `settings` (key/value)

| Key | Value |
|---|---|
| `theme` | `'dark'` or `'light'` |
| `budget_paise` | Monthly budget in paise (`'0'` or missing = no budget) |

### Functions exported from `src/db/index.ts`

| Function | Purpose |
|---|---|
| `initDb()` | Create tables and index (safe to run every launch) |
| `addExpense({amountPaise, title, source, occurredAt, smsHash?})` | Insert (ignores duplicates by `sms_hash`) |
| `deleteExpense(id)` | Delete one expense |
| `listByMonth(year, month)` | Expenses in a month, newest first (month is 0-11) |
| `sumByMonth(year, month)` | Total paise in a month |
| `statsBetween(start, end)` | `{total, count}` for any time range (used by the Today / This Week tiles) |
| `getSetting(key)` / `setSetting(key, value)` | Read/write the settings table |

The type `Expense` = `{id, amountPaise, title, source: 'SMS' | 'MANUAL', occurredAt}`.

---

## 6. Design

Designed in Google Stitch, then rebuilt in React Native. The HTML is only a visual reference.

- **Dark theme** (default): background `#131313`, card `#1c1b1b`, border `#2C2C2C`, text `#F5F5F5`, accent `#8ad6b5`, strong accent (buttons) `#1f6f54`, danger `#E05A4E`.
- **Light theme** (from the newer Home design): background `#FBF9F4`, card `#FFFFFF`, border `#EAE8E3`, text `#1B1C19`, accent `#00563E`, buttons `#1F6F54`, danger `#BA1A1A`.
- One green accent, thin-line icons, 12px card radius, 20px side padding, no gradients, no heavy shadows.
- Expense amounts are shown as negative red: `-₹349`.
- All screens read colours through `useTheme()` and build styles with `makeStyles(colors)` inside a `useMemo`.

### Newer Home design not yet fully built
The latest Stitch Home design also has a bottom navigation bar (Home, Kharcha, Insights, Settings), a "Needs Review" section for SMS transactions, categories and payment mode under each row, and a "View All" link. These are **left out on purpose** until those screens and features exist.

---

## 7. How the app works (flow)

1. `App.tsx` calls `initDb()`, reads the `theme` setting, then renders the app.
2. **Home** loads the month's expenses, total, Today / This Week stats and the budget in one `Promise.all`, every time the screen is focused. It also checks whether `READ_SMS` is granted, to decide whether to show the banner.
3. **+** opens **Add**. Save writes to SQLite with `source: 'MANUAL'`, then goes back, and Home reloads because it is focused again.
4. Long-press a row, confirm, delete, and Home reloads.
5. The theme toggle changes the context, every screen re-renders with new colours, and the choice is saved.

---

## 8. Planned SMS feature (next step)

1. **Permission**: `READ_SMS` + `RECEIVE_SMS` via `PermissionsAndroid` (the Home banner already asks for it).
2. **Kotlin native module** `SmsReaderModule`: reads `content://sms/inbox` since a timestamp and returns `{id, address, body, date}`.
3. **Parser** `src/sms/parser.ts` (pure function, no React imports):
   - Accept only spend messages ("debited", "spent", "paid", "sent").
   - Reject OTPs, promos, credits/refunds ("credited", "received"), balance alerts and failed transactions.
   - Extract amount (`Rs.` / `Rs` / `INR` / `₹`, commas, decimals), merchant (VPA like `swiggy@icici`, "to X", "at X"), date (fall back to the SMS time).
   - Clean the merchant name (`swiggy@icici` → `Swiggy`).
4. **Sync**: on every app open, scan messages since the last scan (store `last_sms_scan_ts` in `settings`), parse, and `addExpense` with `source: 'SMS'` and `smsHash`.
5. **Live detection**: a `BroadcastReceiver` for new SMS. Some phones kill it, so the scan on app open is the safety net.
6. Test the parser with Jest using real message samples (HDFC, SBI, ICICI, Axis, Kotak, Paytm, PhonePe), including negative cases.
7. Test on the emulator with: `adb emu sms send HDFCBK "Rs.349.00 debited from A/c XX4521 to VPA swiggy@icici"`

---

## 9. Commands

```bash
# one-time setup
npx @react-native-community/cli@latest init Kharcha
cd Kharcha
npm install @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context @op-engineering/op-sqlite react-native-svg lucide-react-native @react-native-community/datetimepicker
npm install --save-dev react-native-svg-transformer

# run (two terminals)
npx react-native start --reset-cache
npx react-native run-android

# check phone is connected
adb devices

# type check
npx tsc --noEmit
```

---

## 10. Known issues and gotchas

- **`StatusBar` has no `backgroundColor` prop** in this React Native version. Use only `<StatusBar barStyle=... />`.
- **SVG import error ("Element type is invalid… got: number")** means Metro is not using the SVG transformer. Check `metro.config.js`, then run `npx react-native start --reset-cache` and reinstall with `npx react-native run-android`.
- **op-sqlite row shape** differs between versions, so `rowsOf()` in `src/db/index.ts` handles both `rows` as an array and `rows._array`.
- **Keypad spacing on Add screen**: `body` uses `flexGrow: 1`, and `keypad`, `keyRow` use `flex: 1` with `minHeight: 56` on keys, so the keys stretch and Save sits right under them.
- **Date picker popup** follows the phone's system theme, not the app theme.
- **Metro config changes** always need a full Metro restart with `--reset-cache`.
- Some phones (Xiaomi, Oppo, Vivo, OnePlus) kill background receivers. That is why the SMS scan on app open matters.

---

## 11. Conventions for future changes

- TypeScript, no `any` (except the one `rowsOf` helper).
- Screens never write SQL. They call functions from `src/db`.
- Parser code must not import React Native, so it can be unit-tested.
- Money in paise everywhere, formatted only at display time with `formatINR`.
- Styles: `const makeStyles = (colors: Colors) => StyleSheet.create({...})`, used as `const styles = useMemo(() => makeStyles(colors), [colors])`.
- Keep it simple. Add features only when asked.
- Work in small steps and test each one on the phone before moving on.
