import { Injectable } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Player, GameRoom, GameState } from './game.interfaces';

@Injectable()
export class GameService {
  private rooms: Map<string, GameRoom> = new Map();
  private waitingPlayer: Player | null = null;
  private words: string[] = [];
  private botIntervals: Map<string, NodeJS.Timeout> = new Map();

  onBotUpdate?: (roomId: string) => void;

  constructor() {
    this.loadWords();
  }

  private loadWords(): void {
    try {
      const filePath = join(process.cwd(), 'words.txt');
      const content = readFileSync(filePath, 'utf-8');
      this.words = content
        .split('\n')
        .map(word => word.trim().toUpperCase())
        .filter(word => word.length > 0);
      console.log(`📖 ${this.words.length} palabras cargadas desde words.txt`);
    } catch (error) {
      console.error('No se pudo leer words.txt:', error.message);
      this.words = ['JAVASCRIPT', 'ANGULAR', 'NESTJS', 'WEBSOCKET', 'PROGRAMAR'];
    }
  }


  joinGame(socketId: string): { status: 'waiting' | 'playing'; room?: GameRoom } {
    const newPlayer: Player = {
      id: socketId,
      name: '',
      word: '',
      hiddenWord: [],
      usedLetters: [],
      attempts: 0,
      hasWon: false,
      isEliminated: false,
      isBot: false,
    };

    if (!this.waitingPlayer) {
      this.waitingPlayer = newPlayer;
      setTimeout(() => {
        if (this.waitingPlayer?.id === socketId) {
          console.log('No llegó rival, creando bot...');
          const bot = this.createBotPlayer();
          const room = this.createRoom(this.waitingPlayer, bot);
          this.waitingPlayer = null;
          this.startBot(room.id);
        }
      }, 10000);

      return { status: 'waiting' };
    }

    const room = this.createRoom(this.waitingPlayer, newPlayer);
    this.waitingPlayer = null;
    return { status: 'playing', room };
  }

  private createBotPlayer(): Player {
    return {
      id: 'BOT',
      name: 'Robot',
      word: '',
      hiddenWord: [],
      usedLetters: [],
      attempts: 0,
      hasWon: false,
      isEliminated: false,
      isBot: true,
    };
  }

  private createRoom(player1: Player, player2: Player): GameRoom {
    const roomId = `room_${Date.now()}`;

    player1.name = player1.isBot ? 'Robot' : 'Jugador 1';
    player2.name = player2.isBot ? 'Robot' : 'Jugador 2';

    const word1 = this.getRandomWord();
    let word2 = this.getRandomWord();
    while (word2 === word1) word2 = this.getRandomWord();

    player1.word = word1;
    player1.hiddenWord = Array(word1.length).fill('_');

    player2.word = word2;
    player2.hiddenWord = Array(word2.length).fill('_');

    const room: GameRoom = {
      id: roomId,
      players: [player1, player2],
      isActive: true,
      startedAt: new Date(),
    };

    this.rooms.set(roomId, room);
    return room;
  }

  private startBot(roomId: string): void {
    const interval = setInterval(() => {
      const room = this.rooms.get(roomId);
      if (!room || !room.isActive) {
        clearInterval(interval);
        this.botIntervals.delete(roomId);
        return;
      }

      const bot = room.players.find(p => p.isBot);
      if (!bot || bot.hasWon || bot.isEliminated) {
        clearInterval(interval);
        this.botIntervals.delete(roomId);
        return;
      }

      const letter = this.getRandomLetter(bot.usedLetters);
      if (letter) {
        console.log(`Bot juega: ${letter}`);
        this.guessLetter('BOT', letter);
        if (this.onBotUpdate) {
          this.onBotUpdate(roomId);
        }
      }
    }, 3000);

    this.botIntervals.set(roomId, interval);
  }

  private getRandomLetter(usedLetters: string[]): string | null {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const available = alphabet.filter(l => !usedLetters.includes(l));
    if (available.length === 0) return null;
    return available[Math.floor(Math.random() * available.length)];
  }


  guessLetter(socketId: string, letter: string): GameState | null {
    const room = this.getRoomByPlayerId(socketId);
    if (!room || !room.isActive) return null;

    const player = room.players.find(p => p.id === socketId);
    if (!player || player.hasWon || player.isEliminated) return null;

    const upperLetter = letter.toUpperCase();
    if (player.usedLetters.includes(upperLetter)) return null;

    player.usedLetters.push(upperLetter);

    let isCorrect = false;
    for (let i = 0; i < player.word.length; i++) {
      if (player.word[i] === upperLetter) {
        player.hiddenWord[i] = upperLetter;
        isCorrect = true;
      }
    }

    if (!isCorrect) player.attempts++;
    if (!player.hiddenWord.includes('_')) player.hasWon = true;
    if (player.attempts >= 6) player.isEliminated = true;

    this.checkGameOver(room);
    return this.buildGameState(room, socketId);
  }


  buildGameState(room: GameRoom, forPlayerId: string): GameState {
    const me = room.players.find(p => p.id === forPlayerId)!;
    const opponent = room.players.find(p => p.id !== forPlayerId)!;

    const gameOver = !room.isActive;
    let winner: string | null = null;
    let message = '';

    if (gameOver) {
      if (me.hasWon) {
        winner = me.id;
        message = '¡Ganaste! Adivinaste la palabra.';
      } else if (opponent.hasWon) {
        winner = opponent.id;
        message = opponent.isBot
          ? 'El robot adivinó primero. ¡Inténtalo de nuevo!'
          : 'Tu rival adivinó primero.';
      } else if (me.isEliminated && opponent.isEliminated) {
        message = 'Empate. Ninguno adivinó la palabra.';
      } else if (me.isEliminated) {
        message = 'Te quedaste sin intentos.';
      } else if (opponent.isEliminated) {
        winner = me.id;
        message = opponent.isBot
          ? '¡Ganaste! El robot se quedó sin intentos.'
          : '¡Tu rival se quedó sin intentos. Ganaste!';
      }
    }

    return {
      roomId: room.id,
      yourWord: me.hiddenWord,
      yourAttempts: me.attempts,
      yourUsedLetters: me.usedLetters,
      opponentWord: opponent.hiddenWord,
      opponentAttempts: opponent.attempts,
      isYourTurn: true,
      gameOver,
      winner,
      message,
      actualWord: me.word,
    };
  }

  private checkGameOver(room: GameRoom): void {
    const [p1, p2] = room.players;
    const someoneWon = p1.hasWon || p2.hasWon;
    const someoneEliminated = p1.isEliminated || p2.isEliminated;
    if (someoneWon || someoneEliminated) {
      room.isActive = false;
    }
  }

  getRoomByPlayerId(socketId: string): GameRoom | undefined {
    for (const room of this.rooms.values()) {
      if (room.players.some(p => p.id === socketId)) return room;
    }
    return undefined;
  }

  removePlayer(socketId: string): GameRoom | undefined {
    if (this.waitingPlayer?.id === socketId) {
      this.waitingPlayer = null;
      return undefined;
    }
    const room = this.getRoomByPlayerId(socketId);
    if (room) {
      room.isActive = false;
      const interval = this.botIntervals.get(room.id);
      if (interval) {
        clearInterval(interval);
        this.botIntervals.delete(room.id);
      }
      this.rooms.delete(room.id);
    }
    return room;
  }

  private getRandomWord(): string {
    return this.words[Math.floor(Math.random() * this.words.length)];
  }

  getRoomById(roomId: string): GameRoom | undefined {
    return this.rooms.get(roomId);
  }
}