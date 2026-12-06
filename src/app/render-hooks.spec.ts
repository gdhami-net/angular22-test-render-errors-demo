// Ordinary tests: render, wait, check the DOM. Each component throws in a render hook
// or an output() listener. Without the guard, every test here passes.
import { TestBed } from '@angular/core/testing';
import { ChartPanel, EveryRender, OrderForm, RenderEffect, ValueDir, ValueHost } from './throwing';

describe('render hooks and output() listeners', () => {
  it('afterNextRender: shows the heading', async () => {
    const fixture = TestBed.createComponent(ChartPanel);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h2').textContent).toBe('Sales');
  });

  it('afterNextRender, rethrowApplicationErrors set by hand: shows the heading', async () => {
    TestBed.configureTestingModule({ rethrowApplicationErrors: true });
    const fixture = TestBed.createComponent(ChartPanel);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h2').textContent).toBe('Sales');
  });

  it('afterEveryRender: shows the text', async () => {
    const fixture = TestBed.createComponent(EveryRender);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('rendered');
  });

  it('afterRenderEffect: shows the count', async () => {
    const fixture = TestBed.createComponent(RenderEffect);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('1');
  });

  it('output() listener: Save sets the status', async () => {
    const fixture = TestBed.createComponent(OrderForm);
    await fixture.whenStable();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p').textContent).toBe('saved');
  });

  it('output() listener: emit called from the test', async () => {
    const fixture = TestBed.createComponent(ValueHost);
    await fixture.whenStable();
    const dir = fixture.debugElement.children[0].injector.get(ValueDir);
    dir.value.emit(1);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
