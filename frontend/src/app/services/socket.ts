import { Injectable, OnDestroy } from '@angular/core';
import { Observable } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { GameStartData, GameState } from '../models/game.models';

@Injectable({
  providedIn: 'root',
})
export class SocketService implements OnDestroy {
  private socket: Socket;
  private readonly SERVER_URL = 'http://localhost:3000';

  constructor() {
    this.socket = io(this.SERVER_URL, {
      autoConnect: false,
    });
  }


  connect(): void {
    if (!this.socket.connected) {
      this.socket.connect();
    }
  }

  disconnect(): void {
    if (this.socket.connected) {
      this.socket.disconnect();
    }
  }

  get socketId(): string {
    return this.socket.id ?? '';
  }


  guessLetter(letter: string): void {
    this.socket.emit('guessLetter', { letter });
  }


  onWaiting(): Observable<{ message: string }> {
    return new Observable(observer => {
      this.socket.on('waiting', (data) => observer.next(data));
    });
  }

  onGameStart(): Observable<GameStartData> {
    return new Observable(observer => {
      this.socket.on('gameStart', (data) => observer.next(data));
    });
  }

  onGameUpdate(): Observable<GameState> {
    return new Observable(observer => {
      this.socket.on('gameUpdate', (data) => observer.next(data));
    });
  }

  onGameOver(): Observable<GameState> {
    return new Observable(observer => {
      this.socket.on('gameOver', (data) => observer.next(data));
    });
  }

  onOpponentDisconnected(): Observable<{ message: string }> {
    return new Observable(observer => {
      this.socket.on('opponentDisconnected', (data) => observer.next(data));
    });
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}