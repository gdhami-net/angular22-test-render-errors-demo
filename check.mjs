// npm run check: runs the same specs three times and asserts which tests pass and fail.
//   plain    ng test                     (TestBed defaults)
//   guarded  ng test -c guarded          (setup file: RecordingErrorHandler + afterEach check)
//   rethrow  ng test -c rethrow          (providersFile: an ErrorHandler that rethrows)
// Every line must say PASS; the script exits 1 otherwise.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

let failures = 0;
function check(ok, text) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${text}`);
  if (!ok) failures++;
}

// The versions this demo is about.
const version = (p) => JSON.parse(readFileSync(join('node_modules', p, 'package.json'), 'utf8')).version;
console.log(`@angular/core ${version('@angular/core')}, @angular/build ${version('@angular/build')}, vitest ${version('vitest')}`);
check(version('@angular/core') === '22.3.2', '@angular/core is 22.3.2');

// The two catch blocks the post points at, in the shipped 22.3.2 bundle.
const debugNode = readFileSync('node_modules/@angular/core/fesm2022/_debug_node-chunk.mjs', 'utf8');
const resource = readFileSync('node_modules/@angular/core/fesm2022/_resource-chunk.mjs', 'utf8');
const afterRenderImpl = debugNode.slice(debugNode.indexOf('class AfterRenderImpl'), debugNode.indexOf('class AfterRenderImpl') + 2000);
const outputEmitterRef = resource.slice(resource.indexOf('class OutputEmitterRef'), resource.indexOf('class OutputEmitterRef') + 2000);
check(/errorHandler = inject\(ErrorHandler,/.test(afterRenderImpl) && /this\.errorHandler\?\.handleError\(err\)/.test(afterRenderImpl),
  'AfterRenderImpl injects the public ErrorHandler and calls it from its catch');
check(/errorHandler = inject\(ErrorHandler,/.test(outputEmitterRef) && /this\.errorHandler\?\.handleError\(err\)/.test(outputEmitterRef),
  'OutputEmitterRef injects the public ErrorHandler and calls it from its catch');

mkdirSync('test-results', { recursive: true });

function runSuite(name, extraArgs) {
  const out = join('test-results', `${name}.json`);
  // Name the reporters: Vitest 5 switches to its "minimal" reporter when some environment
  // variables are set, and that one hides console output from passing tests.
  const args = ['ng', 'test', '--watch=false', '--reporters=default', '--reporters=json', `--output-file=${out}`, ...extraArgs];
  const r = spawnSync('npx', args, { encoding: 'utf8', shell: true, maxBuffer: 64 * 1024 * 1024 });
  // Strip colour codes: the CLI keeps colour on even when the output is piped.
  const text = `${r.stdout}\n${r.stderr}`.replace(/\x1b\[[0-9;]*m/g, '');
  writeFileSync(join('test-results', `${name}.log`), text);
  const json = JSON.parse(readFileSync(out, 'utf8'));
  const tests = new Map();
  for (const file of json.testResults) {
    for (const t of file.assertionResults) tests.set(t.title, { status: t.status, messages: t.failureMessages.join('\n') });
  }
  // Console lines per test, from the default reporter's "stderr | file > suite > test" blocks.
  const logs = new Map();
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const head = /^std(?:err|out) \| \S+ > [^>]+ > (.+)$/.exec(line);
    if (head) { current = head[1].trim(); continue; }
    if (/^ [✓❯×]|^⎯/.test(line)) current = null;
    const err = /^ERROR Error: (.+)$/.exec(line);
    if (current && err) logs.set(current, [...(logs.get(current) ?? []), err[1]]);
  }
  // Errors Vitest reports as uncaught, outside any test.
  const uncaught = [...text.matchAll(/Uncaught Exception ⎯+\r?\nError: (.+)/g)].map((m) => m[1].trim());
  return { name, exit: r.status, tests, logs, uncaught, text };
}

function expectRun(run, table) {
  console.log(`--- ${run.name}`);
  for (const [title, want, note] of table) {
    const got = run.tests.get(title);
    check(got?.status === want, `${run.name.padEnd(7)} ${want.padEnd(6)} ${title}${note ? `  (${note})` : ''}`);
  }
}

const H = {
  anr: 'afterNextRender: shows the heading',
  anrFlag: 'afterNextRender, rethrowApplicationErrors set by hand: shows the heading',
  aer: 'afterEveryRender: shows the text',
  are: 'afterRenderEffect: shows the count',
  save: 'output() listener: Save sets the status',
  emit: 'output() listener: emit called from the test',
  click: 'click handler: Go counts the click',
  effect: 'effect(): shows the text',
  dcOnly: 'afterNextRender, detectChanges only: shows the heading',
  noRender: 'afterNextRender, no render at all: creates the component',
  expected: 'effect(): whenStable rejects with the error',
};

// 1. Plain TestBed.
const plain = runSuite('plain', []);
expectRun(plain, [
  [H.anr, 'passed'], [H.anrFlag, 'passed'], [H.aer, 'passed'], [H.are, 'passed'],
  [H.save, 'passed'], [H.emit, 'passed'],
  [H.click, 'passed', 'the error surfaces as an uncaught exception, below'],
  [H.effect, 'failed'],
  [H.dcOnly, 'passed'], [H.noRender, 'passed'], [H.expected, 'passed'],
]);
check(plain.logs.get(H.anr)?.includes('thrown in afterNextRender'), 'plain   afterNextRender error only logged: "ERROR Error: thrown in afterNextRender"');
check(plain.logs.get(H.anrFlag)?.includes('thrown in afterNextRender'), 'plain   same with rethrowApplicationErrors: true, only logged');
check(plain.logs.get(H.aer)?.includes('thrown in afterEveryRender'), 'plain   afterEveryRender error only logged');
check(plain.logs.get(H.are)?.includes('thrown in afterRenderEffect'), 'plain   afterRenderEffect error only logged');
check(plain.logs.get(H.save)?.filter((m) => m === 'thrown in an output() listener').length === 2,
  'plain   output() listener error logged twice (TestBed rethrows it, OutputEmitterRef catches it again)');
check(plain.logs.get(H.dcOnly)?.includes('thrown in afterNextRender'), 'plain   detectChanges() alone runs afterNextRender (error logged)');
check(!plain.logs.has(H.noRender), 'plain   no render at all: the hook never runs, nothing logged');
check(plain.uncaught.length === 1 && plain.uncaught[0] === 'thrown in a click handler',
  'plain   click handler error reaches Vitest as an uncaught exception');
check(plain.exit !== 0, 'plain   run exits non-zero (effect test failed, uncaught click error)');

// 2. With the guard.
const guarded = runSuite('guarded', ['-c', 'guarded']);
expectRun(guarded, [
  [H.anr, 'failed'], [H.anrFlag, 'failed'], [H.aer, 'failed'], [H.are, 'failed'],
  [H.save, 'failed'], [H.emit, 'failed'],
  [H.click, 'failed'], [H.effect, 'failed'],
  [H.dcOnly, 'failed'], [H.noRender, 'passed', 'the hook never ran'], [H.expected, 'passed', 'it clears what it expected'],
]);
check(/^Error: ErrorHandler caught 1 error\(s\)\n/.test(guarded.tests.get(H.anr)?.messages ?? '')
  && guarded.logs.get(H.anr)?.includes('thrown in afterNextRender'),
  'guarded afterNextRender: fails with "ErrorHandler caught 1 error(s)", and the handler still logged the error');
check(/ErrorHandler caught 2 error\(s\)/.test(guarded.tests.get(H.save)?.messages ?? ''),
  'guarded output() listener: the handler saw the error twice');
check(!/Cannot configure the test module/.test(guarded.text), 'guarded no "Cannot configure the test module" errors (the guard resets TestBed before it throws)');

// 3. A rethrowing ErrorHandler instead.
const rethrow = runSuite('rethrow', ['-c', 'rethrow']);
expectRun(rethrow, [
  [H.anr, 'failed'], [H.anrFlag, 'failed'], [H.aer, 'failed'], [H.are, 'failed'],
  [H.save, 'passed', 'the error escapes the click instead, below'], [H.emit, 'failed'],
  [H.click, 'passed'], [H.effect, 'failed'],
  [H.dcOnly, 'failed'], [H.noRender, 'passed'], [H.expected, 'passed'],
]);
check(rethrow.uncaught.includes('thrown in an output() listener'),
  'rethrow output() listener behind a real click: uncaught exception, not a failed test');
check(!rethrow.text.includes('ERROR Error: thrown in afterNextRender'), 'rethrow nothing is logged any more (the handler only throws)');

console.log(failures === 0 ? '\nALL CHECKS PASS' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
