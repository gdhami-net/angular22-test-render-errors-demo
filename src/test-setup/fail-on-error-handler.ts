// Setup file for `ng test -c guarded` (angular.json, test.configurations.guarded.setupFiles).
// Every test gets a RecordingErrorHandler; a test fails if anything reached it.
import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach } from 'vitest';
import { RecordingErrorHandler } from '../testing/recording-error-handler';

let handler: RecordingErrorHandler;

beforeEach(() => {
  handler = new RecordingErrorHandler();
  TestBed.configureTestingModule({
    providers: [{ provide: ErrorHandler, useValue: handler }],
  });
});

afterEach(() => {
  const errors = handler.errors.splice(0);
  if (errors.length === 0) return;
  // Throwing here skips TestBed's own afterEach reset, so reset first.
  TestBed.resetTestingModule();
  throw new Error(`ErrorHandler caught ${errors.length} error(s)`, { cause: errors[0] });
});
