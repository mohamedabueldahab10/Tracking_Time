/** Every error response has this shape: { statusCode, error, message }. */
export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    /** Stable code that clients can check, for example "ALREADY_CLOCKED_IN". */
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const unauthorized = (message = 'Sign in to continue') =>
  new AppError(401, 'UNAUTHORIZED', message);
export const forbidden = (message = 'You do not have access to this') =>
  new AppError(403, 'FORBIDDEN', message);
export const notFound = (what: string) =>
  new AppError(404, `${what.toUpperCase()}_NOT_FOUND`, `${what} not found`);

/** Errors that the database functions raise by name (004 to 007 in the migrations). */
const RAISED: Record<string, { status: number; message: string }> = {
  ALREADY_CLOCKED_IN: { status: 409, message: 'You are already clocked in' },
  NOT_CLOCKED_IN: { status: 409, message: 'You are not clocked in' },
  ALREADY_ON_BREAK: { status: 409, message: 'Your break is already running' },
  ENTRY_NOT_FOUND: { status: 404, message: 'Time entry not found' },
  BREAK_NOT_FOUND: { status: 404, message: 'Break not found' },
  OWN_ENTRY: { status: 403, message: 'Another manager has to review your own time' },
  ENTRY_STILL_OPEN: { status: 409, message: 'This entry is still running' },
  NOTE_REQUIRED: { status: 422, message: 'Write a note of at least 3 characters' },
  INVALID_TIMES: {
    status: 422,
    message: 'The times are not valid. They cannot be in the future or longer than 24 hours',
  },
  OVERLAPPING_TIMES: { status: 409, message: 'The times overlap with another entry or break' },
  BREAK_OUTSIDE_ENTRY: { status: 422, message: 'A break is outside of the working time' },
};

type DbError = { code?: string; message: string };

/** Maps a database error to a safe response. Unknown errors stay a plain 500. */
export function fromDbError(error: DbError): Error {
  const raised = error.code === 'P0001' ? RAISED[error.message] : undefined;
  if (raised) return new AppError(raised.status, error.message, raised.message);

  switch (error.code) {
    case '23P01':
      return new AppError(409, 'OVERLAPPING_SHIFT', 'This person already has a shift at this time');
    case '23505':
      return new AppError(409, 'ALREADY_EXISTS', 'This record already exists');
    case '23503':
      return new AppError(400, 'INVALID_REFERENCE', 'A linked record does not exist');
    case '23514':
      return new AppError(422, 'INVALID_DATA', 'These values are not allowed together');
    case '42501':
      return forbidden();
    case '28000':
    case 'PGRST301':
    case 'PGRST303':
      return unauthorized('Your session has expired');
    default:
      return new Error(`Database error ${error.code ?? ''}: ${error.message}`);
  }
}

/** Returns the data of a Supabase result, or throws a mapped error. */
export function unwrap<T>(result: { data: T; error: DbError | null }): NonNullable<T> {
  if (result.error) throw fromDbError(result.error);
  return result.data as NonNullable<T>;
}
