// The same kind of ordinary test, for the two paths TestBed already rethrows.
// These fail with or without the guard.
import { TestBed } from '@angular/core/testing';
import { ClickThrows, EffectThrows } from './throwing';

describe('paths TestBed rethrows', () => {
  it('click handler: Go counts the click', async () => {
    const fixture = TestBed.createComponent(ClickThrows);
    await fixture.whenStable();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p').textContent).toBe('1');
  });

  it('effect(): shows the text', async () => {
    const fixture = TestBed.createComponent(EffectThrows);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('effect');
  });
});
