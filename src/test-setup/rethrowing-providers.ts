// providersFile for `ng test -c rethrow`: the shortcut people reach for first,
// an ErrorHandler that throws whatever it is given.
import { ErrorHandler, Provider } from '@angular/core';

class RethrowingErrorHandler implements ErrorHandler {
  handleError(error: unknown): void {
    throw error;
  }
}

const providers: Provider[] = [{ provide: ErrorHandler, useClass: RethrowingErrorHandler }];
export default providers;
