/**
 * Database types, in the shape that `supabase gen types typescript` produces.
 * Regenerate them after changing a migration.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = 'employee' | 'manager' | 'admin';
export type EntryStatus = 'pending' | 'approved' | 'corrected';
export type ReportGroup = 'day' | 'week' | 'month';

type ProfileRow = {
  id: string;
  name: string;
  role: UserRole;
  weekly_target_hours: number;
  avatar_path: string | null;
  created_at: string;
};

type ShiftRow = {
  id: string;
  user_id: string;
  planned_start: string;
  planned_end: string;
  location: string;
  cancelled_at: string | null;
  created_at: string;
};

type EntryRow = {
  id: string;
  user_id: string;
  shift_id: string | null;
  clock_in: string;
  clock_out: string | null;
  status: EntryStatus;
  required_break_minutes: number;
  break_deduction_minutes: number;
  approved_by: string | null;
  corrected_by: string | null;
  correction_note: string | null;
  created_at: string;
};

type BreakRow = { id: string; time_entry_id: string; start_at: string; end_at: string | null };

type BreakRuleRow = { id: string; min_work_minutes: number; required_break_minutes: number };

type ChangeRow = {
  id: number;
  time_entry_id: string;
  actor_id: string;
  action: 'corrected' | 'approved';
  note: string | null;
  before: Json;
  after: Json;
  created_at: string;
};

type EntryDetailsRow = Omit<EntryRow, 'created_at'> & {
  day: string;
  break_minutes: number;
  worked_minutes: number;
  late_minutes: number;
  breaks: { id: string; start_at: string; end_at: string | null }[];
  shift: { id: string; planned_start: string; planned_end: string; location: string } | null;
  employee_name: string;
  employee_avatar_path: string | null;
};

type Relation<Name extends string, Column extends string, Target extends string> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: false;
  referencedRelation: Target;
  referencedColumns: ['id'];
};

type Table<Row, Required extends keyof Row, Relations extends unknown[] = []> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Row>;
  Update: Partial<Row>;
  Relationships: Relations;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, 'id' | 'name'>;
      shifts: Table<
        ShiftRow,
        'user_id' | 'planned_start' | 'planned_end' | 'location',
        [Relation<'shifts_user_id_fkey', 'user_id', 'profiles'>]
      >;
      time_entries: Table<
        EntryRow,
        'user_id',
        [
          Relation<'time_entries_user_id_fkey', 'user_id', 'profiles'>,
          Relation<'time_entries_shift_id_fkey', 'shift_id', 'shifts'>,
        ]
      >;
      breaks: Table<
        BreakRow,
        'time_entry_id',
        [Relation<'breaks_time_entry_id_fkey', 'time_entry_id', 'time_entries'>]
      >;
      break_rules: Table<BreakRuleRow, 'min_work_minutes' | 'required_break_minutes'>;
      time_entry_changes: Table<
        ChangeRow,
        'time_entry_id' | 'actor_id' | 'action' | 'before' | 'after',
        [Relation<'time_entry_changes_actor_id_fkey', 'actor_id', 'profiles'>]
      >;
    };
    Views: { time_entry_details: { Row: EntryDetailsRow; Relationships: [] } };
    Functions: {
      clock_in: { Args: Record<PropertyKey, never>; Returns: EntryRow };
      clock_out: { Args: Record<PropertyKey, never>; Returns: EntryRow };
      start_break: { Args: { p_entry_id: string }; Returns: BreakRow };
      end_break: { Args: { p_break_id: string }; Returns: BreakRow };
      settle_entry: { Args: { p_entry_id: string }; Returns: EntryRow };
      correct_entry: {
        Args: {
          p_entry_id: string;
          p_clock_in: string;
          p_clock_out: string;
          p_note: string;
          p_breaks?: Json;
        };
        Returns: EntryRow;
      };
      approve_entry: { Args: { p_entry_id: string }; Returns: EntryRow };
      set_my_avatar: { Args: { p_path: string }; Returns: string | null };
      my_work_days: {
        Args: { p_from: string; p_to: string };
        Returns: {
          day: string;
          worked_minutes: number;
          overtime_minutes: number;
          late_minutes: number;
        }[];
      };
      report_summary: {
        Args: { p_from: string; p_to: string; p_group?: ReportGroup; p_user_id?: string };
        Returns: {
          period_start: string;
          user_id: string;
          name: string;
          worked_minutes: number;
          overtime_minutes: number;
          late_arrivals: number;
          late_minutes: number;
          days_worked: number;
        }[];
      };
      dashboard_summary: { Args: Record<PropertyKey, never>; Returns: Json };
    };
    Enums: { user_role: UserRole; entry_status: EntryStatus };
    CompositeTypes: { [_ in never]: never };
  };
};

export type EntryDetails = Database['public']['Views']['time_entry_details']['Row'];
