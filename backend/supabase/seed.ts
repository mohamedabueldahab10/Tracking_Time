/**
 * Fills an empty project with a manager, 5 employees, and their shifts and time
 * entries of the last 2 weeks: normal days, overtime, late arrivals, a missing break,
 * and a corrected entry. Also plans the next 2 weeks. Run it once: npm run seed
 */
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { env } from '../src/config/env.js';
import { unwrap } from '../src/lib/errors.js';
import { createAnonClient, type Db } from '../src/lib/supabase.js';
import { addDays, cairoDay, cairoInstant } from '../src/lib/time.js';
import type { Database, UserRole } from '../src/types/database.js';

const passwords = z
  .object({ SEED_MANAGER_PASSWORD: z.string().min(8), SEED_EMPLOYEE_PASSWORD: z.string().min(8) })
  .safeParse(process.env);
if (!passwords.success) {
  throw new Error('Set SEED_MANAGER_PASSWORD and SEED_EMPLOYEE_PASSWORD in .env (8+ characters)');
}
const { SEED_MANAGER_PASSWORD, SEED_EMPLOYEE_PASSWORD } = passwords.data;

const service = createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const MANAGER = { email: 'manager@timetracker.test', name: 'Dina Fouad' };
const PAST_DAYS = 14;
const FUTURE_DAYS = 14;
const MINUTE = 60_000;

type Employee = {
  email: string;
  name: string;
  target: number;
  location: string;
  start: string;
  end: string;
  /** Minutes before (-) or after (+) the planned start, for the nth working day. */
  arrival: (n: number) => number;
  /** Minutes before (-) or after (+) the planned end, for the nth working day. */
  departure: (n: number) => number;
  breakMinutes: (n: number) => number;
  /** Also planned on Friday and Saturday, so the test account always has a shift. */
  everyDayAhead?: boolean;
};

const EMPLOYEES: Employee[] = [
  {
    email: 'employee@timetracker.test', name: 'Youssef Nabil', target: 40,
    location: 'Maadi Branch', start: '09:00', end: '17:30', everyDayAhead: true,
    arrival: (n) => (n === 3 ? 12 : -4 + (n % 4)), departure: (n) => (n % 5) * 2,
    breakMinutes: () => 30,
  },
  {
    email: 'salma@timetracker.test', name: 'Salma Fathy', target: 40,
    location: 'Zamalek Branch', start: '10:00', end: '18:30',
    arrival: (n) => (n % 2 === 0 ? 16 + n * 2 : 1), departure: (n) => n % 3,
    breakMinutes: () => 35,
  },
  {
    email: 'karim@timetracker.test', name: 'Karim Adel', target: 40,
    location: 'Maadi Branch', start: '08:00', end: '16:30',
    arrival: (n) => -(n % 6), departure: (n) => 75 + (n % 4) * 20,
    breakMinutes: () => 45,
  },
  {
    email: 'nour@timetracker.test', name: 'Nour Samir', target: 40,
    location: 'Nasr City Branch', start: '12:00', end: '20:30',
    arrival: (n) => (n === 5 ? 9 : -2), departure: (n) => -(n % 3) * 5,
    // Twice without a full break, so the break rule takes off the missing minutes.
    breakMinutes: (n) => (n === 4 ? 0 : n === 8 ? 15 : 30),
  },
  {
    email: 'hana@timetracker.test', name: 'Hana Mostafa', target: 25,
    location: 'Zamalek Branch', start: '09:00', end: '14:00',
    arrival: (n) => (n === 6 ? 22 : 0), departure: (n) => (n % 2) * 5,
    breakMinutes: (n) => (n % 2) * 10,
  },
];

/** 0 = Sunday. The branches are closed on Friday and Saturday. */
const isWorkday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay() < 5;

async function createPerson(
  email: string,
  name: string,
  password: string,
  role: UserRole,
  target: number,
): Promise<string> {
  const created = await service.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { name },
  });
  let id = created.data.user?.id;
  if (created.error) {
    // Already there after an interrupted run: the same password finds the account.
    if (created.error.code !== 'email_exists') throw created.error;
    const found = await createAnonClient().auth.signInWithPassword({ email, password });
    if (found.error) throw new Error(`${email}: ${found.error.message}`);
    id = found.data.user.id;
  }
  unwrap(
    await service
      .from('profiles')
      .update({ role, weekly_target_hours: target })
      .eq('id', id!)
      .select()
      .single(),
  );
  return id!;
}

async function signInManager(): Promise<Db> {
  const db = createAnonClient();
  const { error } = await db.auth.signInWithPassword({
    email: MANAGER.email,
    password: SEED_MANAGER_PASSWORD,
  });
  if (error) throw error;
  const check = await db.rpc('dashboard_summary');
  if (check.error?.code === '42501') {
    throw new Error(
      'The manager token has no manager role. Enable the hook: ' +
        'Authentication > Hooks > Customize Access Token > custom_access_token_hook',
    );
  }
  unwrap(check);
  return db;
}

async function main() {
  if (unwrap(await service.from('shifts').select('id').limit(1)).length > 0) {
    console.log('The database already has shifts. Nothing was changed.');
    return;
  }

  await createPerson(MANAGER.email, MANAGER.name, SEED_MANAGER_PASSWORD, 'manager', 40);
  const manager = await signInManager();
  const ids = new Map<string, string>();
  for (const { email, name, target } of EMPLOYEES) {
    ids.set(email, await createPerson(email, name, SEED_EMPLOYEE_PASSWORD, 'employee', target));
  }
  console.log('Accounts ready');

  const today = cairoDay();
  const days = Array.from({ length: PAST_DAYS + FUTURE_DAYS + 1 }, (_, index) =>
    addDays(today, index - PAST_DAYS),
  );

  const shifts = unwrap(
    await service
      .from('shifts')
      .insert(
        EMPLOYEES.flatMap((person) =>
          days
            .filter((day) => isWorkday(day) || (person.everyDayAhead && day >= today))
            .map((day) => ({
              user_id: ids.get(person.email)!,
              planned_start: cairoInstant(day, person.start).toISOString(),
              planned_end: cairoInstant(day, person.end).toISOString(),
              location: person.location,
            })),
        ),
      )
      .select(),
  );
  console.log(`${shifts.length} shifts ready`);

  const entries = EMPLOYEES.flatMap((person) =>
    shifts
      .filter(
        (shift) =>
          shift.user_id === ids.get(person.email) && cairoDay(new Date(shift.planned_start)) < today,
      )
      .sort((a, b) => Date.parse(a.planned_start) - Date.parse(b.planned_start))
      .map((shift, n) => {
        const clockIn = Date.parse(shift.planned_start) + person.arrival(n) * MINUTE;
        const clockOut = Date.parse(shift.planned_end) + person.departure(n) * MINUTE;
        const breakStart = Date.parse(shift.planned_start) + 210 * MINUTE;
        return {
          row: {
            user_id: shift.user_id,
            shift_id: shift.id,
            clock_in: new Date(clockIn).toISOString(),
            clock_out: new Date(clockOut).toISOString(),
          },
          breakStart,
          breakEnd: breakStart + person.breakMinutes(n) * MINUTE,
        };
      }),
  );

  const saved = unwrap(
    await service
      .from('time_entries')
      .insert(entries.map(({ row }) => row))
      .select('id, user_id, clock_in, clock_out'),
  );
  const idOf = new Map(
    saved.map((entry) => [`${entry.user_id} ${Date.parse(entry.clock_in)}`, entry.id]),
  );
  const keyOf = (row: { user_id: string; clock_in: string }) =>
    idOf.get(`${row.user_id} ${Date.parse(row.clock_in)}`)!;

  unwrap(
    await service
      .from('breaks')
      .insert(
        entries
          .filter(({ breakStart, breakEnd }) => breakEnd > breakStart)
          .map(({ row, breakStart, breakEnd }) => ({
            time_entry_id: keyOf(row),
            start_at: new Date(breakStart).toISOString(),
            end_at: new Date(breakEnd).toISOString(),
          })),
      )
      .select('id'),
  );
  for (const { id } of saved) unwrap(await service.rpc('settle_entry', { p_entry_id: id }));
  console.log(`${saved.length} time entries ready`);

  // The manager has reviewed everything except the last 3 days.
  const reviewed = saved.filter(
    (entry) => cairoDay(new Date(entry.clock_in)) < addDays(today, -3),
  );
  for (const { id } of reviewed) unwrap(await manager.rpc('approve_entry', { p_entry_id: id }));

  const latest = saved
    .filter((entry) => entry.user_id === ids.get('hana@timetracker.test'))
    .sort((a, b) => Date.parse(b.clock_in) - Date.parse(a.clock_in))[0];
  if (latest?.clock_out) {
    unwrap(
      await manager.rpc('correct_entry', {
        p_entry_id: latest.id,
        p_clock_in: latest.clock_in,
        p_clock_out: new Date(Date.parse(latest.clock_out) + 25 * MINUTE).toISOString(),
        p_note: 'Stayed to close the shop, forgot to clock out on time',
      }),
    );
  }
  console.log(`${reviewed.length} entries approved, 1 corrected`);
  console.log(`Manager: ${MANAGER.email}\nEmployee: ${EMPLOYEES[0]!.email}`);
}

await main();
