import { Component } from '@angular/core';
import { ChartPanel, OrderForm } from './throwing';

// Only here so `ng build` has something to compile. The point of the demo is the specs.
@Component({
  selector: 'app-root',
  imports: [ChartPanel, OrderForm],
  templateUrl: './app.html',
})
export class App {}
