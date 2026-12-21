import { HttpException, HttpStatus } from '@nestjs/common';

const STATUS = {
  notConfigured: HttpStatus.CONFLICT,
  unreachable: HttpStatus.BAD_GATEWAY,
  llmError: HttpStatus.BAD_GATEWAY,
  toolsUnavailable: HttpStatus.SERVICE_UNAVAILABLE,
  timeout: HttpStatus.GATEWAY_TIMEOUT,
} as const;

/** The frontend translates `code`; `message` only carries the details given by the LLM. */
export class ChatError extends HttpException {
  constructor(code: keyof typeof STATUS, message = '') {
    super({ code, message }, STATUS[code]);
  }
}
