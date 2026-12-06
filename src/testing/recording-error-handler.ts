import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';

// Keeps every error Angular hands to ErrorHandler, and still logs it.
export class RecordingErrorHandler extends ErrorHandler {
  readonly errors: unknown[] = [];

  override handleError(error: unknown): void {
    this.errors.push(error);
    super.handleError(error);
  }
}

// For a test that expects an error: returns what the handler caught and clears it,
// so the afterEach check in the setup file doesn't fail the test.
// Returns [] when the setup file isn't installed.
export function takeCaughtErrors(): unknown[] {
  const handler = TestBed.inject(ErrorHandler) as Partial<RecordingErrorHandler>;
  return handler.errors?.splice(0) ?? [];
}
