import { Component } from '@angular/core';
import { GameComponent } from './components/game/game';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [GameComponent],
  template: `<app-game />`,
})
export class App { }