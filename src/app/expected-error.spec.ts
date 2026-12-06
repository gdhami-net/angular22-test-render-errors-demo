// A test that wants an error. It passes in all runs: it asserts the error, then
// clears what the guard recorded (a no-op when the guard isn't installed).
import { TestBed } from '@angular/core/testing';
import { takeCaughtErrors } from '../testing/recording-error-handler';
import { EffectThrows } from './throwing';

describe('a test that expects the error', () => {
  it('effect(): whenStable rejects with the error', async () => {
    const fixture = TestBed.createComponent(EffectThrows);
    await expect(fixture.whenStable()).rejects.toThrow('thrown in effect()');
    takeCaughtErrors();
  });
});
