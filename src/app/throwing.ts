// Small components that throw in one place each. The specs render them the way an
// ordinary test would and check the DOM; none of them expects an error.
import {
  afterEveryRender,
  afterNextRender,
  afterRenderEffect,
  Component,
  Directive,
  effect,
  output,
  signal,
} from '@angular/core';

// Thrown in afterNextRender: only reaches ErrorHandler.
@Component({
  selector: 'app-chart-panel',
  template: `<h2>Sales</h2>`,
})
export class ChartPanel {
  constructor() {
    afterNextRender(() => {
      throw new Error('thrown in afterNextRender');
    });
  }
}

// Thrown in afterEveryRender: only reaches ErrorHandler.
@Component({
  selector: 'app-every-render',
  template: `<p>rendered</p>`,
})
export class EveryRender {
  constructor() {
    afterEveryRender(() => {
      throw new Error('thrown in afterEveryRender');
    });
  }
}

// Thrown in afterRenderEffect: only reaches ErrorHandler.
@Component({
  selector: 'app-render-effect',
  template: `<p>{{ count() }}</p>`,
})
export class RenderEffect {
  count = signal(1);
  constructor() {
    afterRenderEffect(() => {
      this.count();
      throw new Error('thrown in afterRenderEffect');
    });
  }
}

// A child with an output(), and a parent whose listener on it throws.
@Component({
  selector: 'app-save-button',
  template: `<button type="button" (click)="saved.emit()">Save</button>`,
})
export class SaveButton {
  saved = output<void>();
}

@Component({
  selector: 'app-order-form',
  imports: [SaveButton],
  template: `<app-save-button (saved)="onSaved()" /><p>{{ status() }}</p>`,
})
export class OrderForm {
  status = signal('draft');
  onSaved() {
    this.status.set('saved');
    throw new Error('thrown in an output() listener');
  }
}

// The issue's own shape: a directive output, emitted from the test.
@Directive({ selector: '[appValue]' })
export class ValueDir {
  value = output<number>();
}

@Component({
  selector: 'app-value-host',
  imports: [ValueDir],
  template: `<div appValue (value)="fail()"></div>`,
})
export class ValueHost {
  fail() {
    throw new Error('thrown in an output() listener, emitted from the test');
  }
}

// For contrast: a click handler bound in the template.
@Component({
  selector: 'app-click-throws',
  template: `<button type="button" (click)="onClick()">Go</button><p>{{ clicks() }}</p>`,
})
export class ClickThrows {
  clicks = signal(0);
  onClick() {
    this.clicks.update((n) => n + 1);
    throw new Error('thrown in a click handler');
  }
}

// For contrast: an effect() in a component.
@Component({
  selector: 'app-effect-throws',
  template: `<p>effect</p>`,
})
export class EffectThrows {
  constructor() {
    effect(() => {
      throw new Error('thrown in effect()');
    });
  }
}
