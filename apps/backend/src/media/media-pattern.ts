export function isMediaPattern(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return false;
  }
  try {
    new RegExp(value, 'i');
    return true;
  } catch {
    return false;
  }
}
