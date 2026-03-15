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
    actualWord?: string;
}

export interface GameStartData extends GameState {
    playerName: string;
    opponentName: string;
    wordLength: number;
}

export type GameStatus = 'idle' | 'waiting' | 'playing' | 'finished';