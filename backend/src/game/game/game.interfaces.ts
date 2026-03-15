export interface Player {
  id: string;
  name: string;
  word: string;
  hiddenWord: string[];
  usedLetters: string[];
  attempts: number;
  hasWon: boolean;
  isEliminated: boolean;
  isBot: boolean;
}

export interface GameRoom {
  id: string;
  players: Player[];
  isActive: boolean;
  startedAt: Date;
}

export interface GameState {
  roomId: string;
  yourWord: string[];
  yourAttempts: number;
  yourUsedLetters: string[];
  opponentWord: string[];
  opponentAttempts: number;
  isYourTurn: boolean;
  gameOver: boolean;
  winner: string | null;
  message: string;
  actualWord: string;
}