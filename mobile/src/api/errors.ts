/** The server answered with an error: { statusCode, error, message }. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** The server could not be reached. */
export class NetworkError extends Error {
  constructor() {
    super('No connection to the server. Check your internet and try again.');
    this.name = 'NetworkError';
  }
}

export function toApiError(status: number, body: string): ApiError {
  try {
    const { error, message } = JSON.parse(body) as { error?: unknown; message?: unknown };
    if (typeof error === 'string' && typeof message === 'string') {
      return new ApiError(status, error, message);
    }
  } catch {
    // Not from our API, for example an error page of the host.
  }
  return new ApiError(status, 'UNEXPECTED', 'Something went wrong. Please try again.');
}

export const messageOf = (error: unknown) =>
  error instanceof ApiError || error instanceof NetworkError
    ? error.message
    : 'Something went wrong. Please try again.';
