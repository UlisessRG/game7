import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-keyboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="keyboard">
      @for (letter of alphabet; track letter) {
        <button
          class="key"
          [class.used-correct]="isCorrect(letter)"
          [class.used-wrong]="isWrong(letter)"
          [disabled]="usedLetters.includes(letter) || disabled"
          (click)="onLetterClick(letter)">
          {{ letter }}
        </button>
      }
    </div>
  `,
  styles: [`
    .keyboard {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      justify-content: center;
      max-width: 380px;
      margin: 0 auto;
    }
    .key {
      width: 36px;
      height: 36px;
      border: 1.5px solid #ccc;
      border-radius: 6px;
      background: #fff;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
      transition: all 0.15s;
    }
    .key:hover:not(:disabled) {
      background: #f0f0f0;
      border-color: #999;
    }
    .key:disabled { cursor: not-allowed; opacity: 0.5; }
    .key.used-correct {
      background: #22c55e;
      color: #fff;
      border-color: #16a34a;
      opacity: 1;
    }
    .key.used-wrong {
      background: #ef4444;
      color: #fff;
      border-color: #dc2626;
      opacity: 1;
    }
  `],
})
export class KeyboardComponent {
  @Input() usedLetters: string[] = [];
  @Input() correctLetters: string[] = [];
  @Input() disabled = false;
  @Output() letterSelected = new EventEmitter<string>();

  readonly alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  onLetterClick(letter: string): void {
    this.letterSelected.emit(letter);
  }

  isCorrect(letter: string): boolean {
    return this.correctLetters.includes(letter);
  }

  isWrong(letter: string): boolean {
    return this.usedLetters.includes(letter) && !this.correctLetters.includes(letter);
  }
}