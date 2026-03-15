import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-hangman-board',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg viewBox="0 0 200 220" class="hangman-svg">

      
      <line x1="20" y1="210" x2="180" y2="210" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
      <line x1="60" y1="210" x2="60" y2="20"  stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
      <line x1="60" y1="20"  x2="130" y2="20"  stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
      <line x1="130" y1="20" x2="130" y2="45"  stroke="currentColor" stroke-width="4" stroke-linecap="round"/>

      @if (attempts >= 1) {
        <circle cx="130" cy="58" r="13" stroke="currentColor" stroke-width="3" fill="none"/>
      }
     
      @if (attempts >= 2) {
        <line x1="130" y1="71" x2="130" y2="130" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
      }
     
      @if (attempts >= 3) {
        <line x1="130" y1="85" x2="105" y2="110" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
      }
     
      @if (attempts >= 4) {
        <line x1="130" y1="85" x2="155" y2="110" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
      }
      
      @if (attempts >= 5) {
        <line x1="130" y1="130" x2="105" y2="160" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
      }
   
      @if (attempts >= 6) {
        <line x1="130" y1="130" x2="155" y2="160" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
      }

    </svg>

    <p class="attempts-label">
      {{ attempts }}/6 intentos fallidos
    </p>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; align-items: center; }
    .hangman-svg { width: 160px; height: 176px; color: var(--text-color, #333); }
    .attempts-label { margin-top: 8px; font-size: 13px; color: #888; }
  `],
})
export class HangmanBoardComponent {
  @Input() attempts = 0;
}