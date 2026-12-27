/** User-facing message for a failed request; API errors carry the server's message. */
export function errorMessage(error: unknown): string {
  return error instanceof Error && error.name === 'ApiError'
    ? error.message
    : 'Something went wrong';
}
