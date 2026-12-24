import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ErrorHandler } from '@angular/core';

/** Refused modifications are already notified, and some callers do not handle them. */
export class PreviewErrorHandler extends ErrorHandler {
  override handleError(error: unknown): void {
    if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.Forbidden) {
      return;
    }
    super.handleError(error);
  }
}
