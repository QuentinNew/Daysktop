import { Language } from '@prisma/client';

export function isLanguage(value: unknown): value is Language {
  return Object.values<unknown>(Language).includes(value);
}
