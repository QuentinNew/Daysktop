import { BadRequestException } from '@nestjs/common';

export interface LlmConnection {
  baseUrl: string;
  model: string;
  apiKey: string | null;
}

export interface LlmConnectionUpdate {
  baseUrl: string;
  model: string;
  /** Undefined keeps the saved key, null removes it. */
  apiKey?: string | null;
}

export type LlmConnectionBody = Partial<Record<keyof LlmConnectionUpdate, unknown>>;

function parseBaseUrl(value: unknown): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!URL.canParse(text) || !['http:', 'https:'].includes(new URL(text).protocol)) {
    throw new BadRequestException('Invalid baseUrl');
  }
  return text.replace(/\/+$/, '');
}

function parseModel(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new BadRequestException('Invalid model');
  }
  return value.trim();
}

function parseApiKey(value: unknown): string | null | undefined {
  if (value === undefined || value === null) {
    return value;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    throw new BadRequestException('Invalid apiKey');
  }
  return value.trim();
}

export function parseLlmConnection(body: LlmConnectionBody): LlmConnectionUpdate {
  return {
    baseUrl: parseBaseUrl(body.baseUrl),
    model: parseModel(body.model),
    apiKey: parseApiKey(body.apiKey),
  };
}
