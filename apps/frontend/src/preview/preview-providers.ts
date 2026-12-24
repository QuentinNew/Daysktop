import { HttpBackend } from '@angular/common/http';
import { EnvironmentProviders, ErrorHandler, Provider } from '@angular/core';
import { PreviewBackend } from './preview-backend';
import { PreviewErrorHandler } from './preview-error-handler';

export const previewProviders: (Provider | EnvironmentProviders)[] = [
  { provide: HttpBackend, useClass: PreviewBackend },
  { provide: ErrorHandler, useClass: PreviewErrorHandler },
];
