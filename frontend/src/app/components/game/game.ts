import { Component, OnInit, OnDestroy, NgZone, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { SocketService } from '../../services/socket';
import { HangmanBoardComponent } from '../hangman-board/hangman-board';
import { KeyboardComponent } from '../keyboard/keyboard';
import { GameStartData, GameState, GameStatus } from '../../models/game.models';

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [CommonModule, HangmanBoardComponent, KeyboardComponent],
  templateUrl: './game.html',
  styleUrls: ['./game.scss'],
})
export class GameComponent implements OnInit, OnDestroy {

  status: GameStatus = 'idle';
  playerName = '';
  opponentName = '';
  gameState: GameState | null = null;
  statusMessage = '';
  correctLetters: string[] = [];

  private subs = new Subscription();

  constructor(
    private socketService: SocketService,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.socketService.onWaiting().subscribe(data => {
        this.ngZone.run(() => {
          this.status = 'waiting';
          this.statusMessage = data.message;
          this.cdr.detectChanges();
        });
      })
    );

    this.subs.add(
      this.socketService.onGameStart().subscribe((data: GameStartData) => {
        this.ngZone.run(() => {
          this.status = 'playing';
          this.playerName = data.playerName;
          this.opponentName = data.opponentName;
          this.gameState = data;
          this.updateCorrectLetters();
          this.cdr.detectChanges();
        });
      })
    );

    this.subs.add(
      this.socketService.onGameUpdate().subscribe((state: GameState) => {
        this.ngZone.run(() => {
          this.gameState = state;
          this.updateCorrectLetters();
          this.cdr.detectChanges();
        });
      })
    );

    this.subs.add(
      this.socketService.onGameOver().subscribe((state: GameState) => {
        this.ngZone.run(() => {
          this.gameState = state;
          this.status = 'finished';
          this.statusMessage = state.message;
          this.updateCorrectLetters();
          this.cdr.detectChanges();
        });
      })
    );

    this.subs.add(
      this.socketService.onOpponentDisconnected().subscribe(data => {
        this.ngZone.run(() => {
          this.status = 'finished';
          this.statusMessage = data.message;
          this.cdr.detectChanges();
        });
      })
    );
  }

  joinGame(): void {
    this.status = 'waiting';
    this.socketService.connect();
  }

  onLetterSelected(letter: string): void {
    if (this.status !== 'playing' || !this.gameState || this.gameState.gameOver) return;
    this.socketService.guessLetter(letter);
  }

  playAgain(): void {
    this.socketService.disconnect();
    this.status = 'idle';
    this.gameState = null;
    this.playerName = '';
    this.opponentName = '';
    this.statusMessage = '';
    this.correctLetters = [];
    this.cdr.detectChanges();
  }

  private updateCorrectLetters(): void {
    if (!this.gameState) return;
    this.correctLetters = this.gameState.yourUsedLetters.filter(letter =>
      this.gameState!.yourWord.includes(letter)
    );
  }

  get wordDisplay(): string {
    return this.gameState?.yourWord.join(' ') ?? '';
  }

  get opponentWordDisplay(): string {
    return this.gameState?.opponentWord.join(' ') ?? '';
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.socketService.disconnect();
  }
}