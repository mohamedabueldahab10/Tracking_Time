export type User = {
  id: string;
  name: string;
  role: 'employee' | 'manager' | 'admin';
  email: string | null;
  weekly_target_hours: number;
  avatar_url: string | null;
};

export type ApiSession = { token: string; expires_at: string };

export type Shift = { id: string; planned_start: string; planned_end: string; location: string };

export type Break = { id: string; start_at: string; end_at: string | null };

export type EntryStatus = 'pending' | 'approved' | 'corrected';

export type TimeEntry = {
  id: string;
  day: string;
  clock_in: string;
  clock_out: string | null;
  status: EntryStatus;
  worked_minutes: number;
  break_minutes: number;
  required_break_minutes: number;
  break_deduction_minutes: number;
  late_minutes: number;
  breaks: Break[];
  shift: Shift | null;
  correction_note: string | null;
};

export type BreakRule = { min_work_minutes: number; required_break_minutes: number };

export type Today = {
  server_time: string;
  open_entry: TimeEntry | null;
  entries: TimeEntry[];
  shifts: Shift[];
  break_rules: BreakRule[];
};

export type WorkDay = {
  day: string;
  worked_minutes: number;
  overtime_minutes: number;
  late_minutes: number;
};

export type Page<T> = { items: T[]; page: number; limit: number; total: number };
