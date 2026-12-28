export function errorMessage(error: unknown): string {
  return error instanceof Error && error.name === 'ApiError'
    ? error.message
    : 'Something went wrong';
}
