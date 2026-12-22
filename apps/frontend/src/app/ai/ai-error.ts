import { HttpErrorResponse } from '@angular/common/http';
import { TranslateService } from '@ngx-translate/core';

const CODES = ['notConfigured', 'unreachable', 'llmError', 'toolsUnavailable', 'timeout'];

export function aiErrorMessage(translate: TranslateService, error: unknown): string {
  const body = error instanceof HttpErrorResponse ? error.error : null;
  const code = CODES.includes(body?.code) ? body.code : 'unknown';
  return translate.instant(`ai.errors.${code}`, { message: body?.message });
}
