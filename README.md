# angular22-test-render-errors-demo

Which errors fail an Angular 22.3 `TestBed` test, and which are only logged.

Errors thrown in `afterNextRender`, `afterEveryRender`, `afterRenderEffect` and in a listener
on an `output()` go to `ErrorHandler`, which logs them, and the test stays green. Errors in an
`effect()` or a click handler are rethrown, as the
[error-handling guide](https://angular.dev/best-practices/error-handling) says. A small
test-only `ErrorHandler` that records errors, plus an `afterEach` check, turns the logged ones
into failures.

Companion to the post "Make an Angular test fail when afterNextRender or an output() listener
throws" on gdhami.net. Angular issue: https://github.com/angular/angular/issues/72312 (open
when this was written), fix PR: https://github.com/angular/angular/pull/72313 (open).

## Run it

```sh
npm install
npm run check
```

`npm run check` (`check.mjs`) runs the same 11 tests three ways and asserts which pass and
which fail each time. Every line must say `PASS`; it exits 1 otherwise. The logs and JSON
reports go to `test-results/`.

| Run | Command | What it adds |
|---|---|---|
| plain | `ng test --watch=false` | nothing, TestBed defaults |
| guarded | `ng test --watch=false -c guarded` | `setupFiles`: `src/test-setup/fail-on-error-handler.ts` |
| rethrow | `ng test --watch=false -c rethrow` | `providersFile`: `src/test-setup/rethrowing-providers.ts` |

Both test configurations are in `angular.json` under `projects.*.architect.test.configurations`.

## Versions (exact, all pinned)

- Node 26.12.1, npm 11.20.0, Windows 11
- `@angular/core`, `common`, `compiler`, `compiler-cli`, `platform-browser` 22.3.2
- `@angular/cli` and `@angular/build` 22.3.0 (the newest of each on npm on 2026-12-06)
- Vitest 5.1.2 with jsdom 31.0.1 (the defaults of a new 22.3 workspace), TypeScript 6.0.3,
  RxJS 7.8.2, tslib 2.9.1
- Zoneless (no `zone.js`), the default for a new workspace

## What it proves

`check.mjs` output from the last run:

```
@angular/core 22.3.2, @angular/build 22.3.0, vitest 5.1.2
PASS  @angular/core is 22.3.2
PASS  AfterRenderImpl injects the public ErrorHandler and calls it from its catch
PASS  OutputEmitterRef injects the public ErrorHandler and calls it from its catch
--- plain
PASS  plain   passed afterNextRender: shows the heading
PASS  plain   passed afterNextRender, rethrowApplicationErrors set by hand: shows the heading
PASS  plain   passed afterEveryRender: shows the text
PASS  plain   passed afterRenderEffect: shows the count
PASS  plain   passed output() listener: Save sets the status
PASS  plain   passed output() listener: emit called from the test
PASS  plain   passed click handler: Go counts the click  (the error surfaces as an uncaught exception, below)
PASS  plain   failed effect(): shows the text
PASS  plain   passed afterNextRender, detectChanges only: shows the heading
PASS  plain   passed afterNextRender, no render at all: creates the component
PASS  plain   passed effect(): whenStable rejects with the error
PASS  plain   afterNextRender error only logged: "ERROR Error: thrown in afterNextRender"
PASS  plain   same with rethrowApplicationErrors: true, only logged
PASS  plain   afterEveryRender error only logged
PASS  plain   afterRenderEffect error only logged
PASS  plain   output() listener error logged twice (TestBed rethrows it, OutputEmitterRef catches it again)
PASS  plain   detectChanges() alone runs afterNextRender (error logged)
PASS  plain   no render at all: the hook never runs, nothing logged
PASS  plain   click handler error reaches Vitest as an uncaught exception
PASS  plain   run exits non-zero (effect test failed, uncaught click error)
--- guarded
PASS  guarded failed afterNextRender: shows the heading
PASS  guarded failed afterNextRender, rethrowApplicationErrors set by hand: shows the heading
PASS  guarded failed afterEveryRender: shows the text
PASS  guarded failed afterRenderEffect: shows the count
PASS  guarded failed output() listener: Save sets the status
PASS  guarded failed output() listener: emit called from the test
PASS  guarded failed click handler: Go counts the click
PASS  guarded failed effect(): shows the text
PASS  guarded failed afterNextRender, detectChanges only: shows the heading
PASS  guarded passed afterNextRender, no render at all: creates the component  (the hook never ran)
PASS  guarded passed effect(): whenStable rejects with the error  (it clears what it expected)
PASS  guarded afterNextRender: fails with "ErrorHandler caught 1 error(s)", and the handler still logged the error
PASS  guarded output() listener: the handler saw the error twice
PASS  guarded no "Cannot configure the test module" errors (the guard resets TestBed before it throws)
--- rethrow
PASS  rethrow failed afterNextRender: shows the heading
PASS  rethrow failed afterNextRender, rethrowApplicationErrors set by hand: shows the heading
PASS  rethrow failed afterEveryRender: shows the text
PASS  rethrow failed afterRenderEffect: shows the count
PASS  rethrow passed output() listener: Save sets the status  (the error escapes the click instead, below)
PASS  rethrow failed output() listener: emit called from the test
PASS  rethrow passed click handler: Go counts the click
PASS  rethrow failed effect(): shows the text
PASS  rethrow failed afterNextRender, detectChanges only: shows the heading
PASS  rethrow passed afterNextRender, no render at all: creates the component
PASS  rethrow passed effect(): whenStable rejects with the error
PASS  rethrow output() listener behind a real click: uncaught exception, not a failed test
PASS  rethrow nothing is logged any more (the handler only throws)

ALL CHECKS PASS
```

Vitest's own summary lines for the three runs:

- plain: `Tests  1 failed | 10 passed (11)`, `Errors  1 error`
- guarded: `Tests  9 failed | 2 passed (11)`, `Errors  1 error`
- rethrow: `Tests  7 failed | 4 passed (11)`, `Errors  2 errors`

## Where it lives in Angular's source (22.3.x)

- `packages/core/src/render3/after_render/manager.ts`: line 51 injects the public
  `ErrorHandler`, line 95 calls `this.errorHandler?.handleError(err)` in the catch around each
  render hook.
- `packages/core/src/authoring/output/output_emitter_ref.ts`: line 36 injects it, line 109
  calls it in the catch around each listener.
- What TestBed rethrows goes through the internal application error handler instead, which
  `TestBed` replaces with one that calls `ErrorHandler` and then rethrows (or rejects a pending
  `whenStable()`). In the shipped bundle it's `TestBedApplicationErrorHandler` in
  `@angular/core/fesm2022/testing.mjs`.

`check.mjs` asserts the two catch blocks in the shipped 22.3.2 bundle, so a version where they
change makes the check fail at the top.

## Files

- `src/app/throwing.ts`: small components that each throw in one place.
- `src/app/render-hooks.spec.ts`: ordinary tests (render, wait, check the DOM) for the three
  render hooks and two `output()` listeners.
- `src/app/contrast.spec.ts`: the same kind of test for a click handler and an `effect()`.
- `src/app/no-wait.spec.ts`: tests that never call `fixture.whenStable()`.
- `src/app/expected-error.spec.ts`: a test that wants an error, and clears it.
- `src/testing/recording-error-handler.ts`: `RecordingErrorHandler` and `takeCaughtErrors()`.
- `src/test-setup/fail-on-error-handler.ts`: the guard (setup file).
- `src/test-setup/rethrowing-providers.ts`: the shortcut that doesn't hold up (providers file).

## Edge cases the post leaves out

- **The `output()` error is logged twice.** The template listener wrapper sends the error to
  the internal handler, TestBed's version logs it through `ErrorHandler` and rethrows, and
  `OutputEmitterRef.emit` catches that rethrow and hands it to `ErrorHandler` again. With the
  guard, the message says `caught 2 error(s)`.
- **A click handler "rethrows", but not into the test.** Angular rethrows inside the DOM
  listener. jsdom's event dispatch turns that into an uncaught exception, so
  `button.click()` returns normally, the test itself is marked passed, and Vitest fails the
  whole run under "Unhandled Errors" with "The last test to run before this error was ...".
  With the guard, the test that clicked fails too, so the error lands on the right test.
- **The guard has to reset TestBed before it throws.** Vitest runs `afterEach` hooks newest
  first and skips the rest once one throws. The CLI's TestBed setup registers its own reset
  before the setup files run, so a guard that only throws leaves TestBed configured, and the
  next test in the same file fails with "Cannot configure the test module when the test
  module has already been instantiated."
- **Tests that never wait.** `fixture.detectChanges()` alone runs `afterNextRender`, so the
  guard catches it. A test that only creates the component and never renders never runs the
  hook, so there's nothing to catch; the guard lets it pass.
- **Tests that expect an error.** Call `takeCaughtErrors()` after asserting the error; it
  returns and clears what the handler recorded. Without the guard installed it returns `[]`.
- **The rethrowing `ErrorHandler`** (`-c rethrow`) fails most of the same tests, but the
  `output()` listener behind a real click still passes: the error leaves the DOM listener as
  an uncaught exception pinned on "the last test to run". It also stops the console line,
  since the handler only throws.
- **`rethrowApplicationErrors: true`** is already the default and changes nothing for these
  hooks. In 22.3.2 `TestModuleMetadata` has no other option about errors except
  `errorOnUnknownElements` and `errorOnUnknownProperties`.
- **Vitest's reporter.** Vitest 5 switches to its "minimal" reporter when some environment
  variables are set, and that one hides console output from passing tests. `check.mjs`
  names its reporters (`--reporters=default --reporters=json`). Run `ng test` with
  `--reporters=verbose` to see every `ERROR` line yourself.
- The CLI keeps colour codes on when its output is piped; `check.mjs` strips them before it
  reads the log.

## License

MIT, see `LICENSE`.
