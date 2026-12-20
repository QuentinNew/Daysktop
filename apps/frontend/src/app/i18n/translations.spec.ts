import { describe, expect, it } from 'vitest';
import en from './en.json';
import fr from './fr.json';

function flatten(translations: object, prefix = ''): [string, string][] {
  return Object.entries(translations).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value] as [string, string]] : flatten(value, `${prefix}${key}.`),
  );
}

function parameters(text: string): string[] {
  return (text.match(/{{\w+}}/g) ?? []).sort();
}

describe('translations', () => {
  const english = new Map(flatten(en));
  const french = new Map(flatten(fr));

  it('has the same keys in both languages', () => {
    expect([...french.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it('has no empty text', () => {
    expect([...english, ...french].filter(([, text]) => text.trim() === '')).toEqual([]);
  });

  it('uses the same parameters in both languages', () => {
    for (const [key, text] of english) {
      expect(parameters(french.get(key) ?? ''), key).toEqual(parameters(text));
    }
  });
});
