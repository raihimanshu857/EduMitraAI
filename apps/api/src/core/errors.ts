export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export function fail(status: number, code: string, message: string): never {
  throw new ApiError(status, code, message);
}
export function found<T>(value: T): NonNullable<T> {
  if (value == null) return fail(404, 'NOT_FOUND', 'Resource not found');
  return value;
}
export function check(
  value: unknown,
  status: number,
  code: string,
  message: string,
): asserts value {
  if (!value) fail(status, code, message);
}
export const acknowledged = { acknowledged: true } as const;
