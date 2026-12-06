// Tests that never call fixture.whenStable(). Does the hook run at all, and does the
// guard see its error?
import { TestBed } from '@angular/core/testing';
import { ChartPanel } from './throwing';

describe('tests that never wait', () => {
  it('afterNextRender, detectChanges only: shows the heading', () => {
    const fixture = TestBed.createComponent(ChartPanel);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h2').textContent).toBe('Sales');
  });

  it('afterNextRender, no render at all: creates the component', () => {
    const fixture = TestBed.createComponent(ChartPanel);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
