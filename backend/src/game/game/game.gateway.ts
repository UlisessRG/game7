import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, OnGatewayDisconnect,
  MessageBody, ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';

@WebSocketGateway({ cors: { origin: '*' } })
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {

  @WebSocketServer()
  server: Server;

  private botCheckIntervals: Map<string, NodeJS.Timeout> = new Map();

  constructor(private readonly gameService: GameService) {
    this.gameService.onBotUpdate = (roomId: string) => {
      this.emitStateToRoom(roomId);
    };
  }

  handleConnection(client: Socket) {
    console.log(`Jugador conectado: ${client.id}`);
    const result = this.gameService.joinGame(client.id);

    if (result.status === 'waiting') {
      client.emit('waiting', {
        message: 'Esperando rival... (el robot entrará en 10 segundos)',
      });

      const checkBot = setInterval(() => {
        const room = this.gameService.getRoomByPlayerId(client.id);
        if (room) {
          clearInterval(checkBot);
          this.botCheckIntervals.delete(client.id);

          const botPlayer = room.players.find(p => p.isBot);
          if (!botPlayer) return;

          const humanPlayer = room.players.find(p => !p.isBot)!;
          client.join(room.id);
          const state = this.gameService.buildGameState(room, humanPlayer.id);
          client.emit('gameStart', {
            ...state,
            playerName: humanPlayer.name,
            opponentName: botPlayer.name,
            wordLength: state.yourWord.length,
          });
          console.log(`Partida contra bot iniciada: ${room.id}`);
        }
      }, 500);

      this.botCheckIntervals.set(client.id, checkBot);

    } else if (result.status === 'playing' && result.room) {
      const room = result.room;
      const [player1, player2] = room.players;

      const pendingInterval = this.botCheckIntervals.get(player1.id);
      if (pendingInterval) {
        clearInterval(pendingInterval);
        this.botCheckIntervals.delete(player1.id);
      }

      const waitingSocket = this.server.sockets.sockets.get(player1.id);
      waitingSocket?.join(room.id);
      client.join(room.id);

      const stateP1 = this.gameService.buildGameState(room, player1.id);
      const stateP2 = this.gameService.buildGameState(room, player2.id);

      this.server.to(player1.id).emit('gameStart', {
        ...stateP1,
        playerName: player1.name,
        opponentName: player2.name,
        wordLength: player1.word.length,
      });

      this.server.to(player2.id).emit('gameStart', {
        ...stateP2,
        playerName: player2.name,
        opponentName: player1.name,
        wordLength: player2.word.length,
      });

      console.log(`Partida iniciada: ${room.id}`);
    }
  }

  handleDisconnect(client: Socket) {
    console.log(`Jugador desconectado: ${client.id}`);


    const pendingInterval = this.botCheckIntervals.get(client.id);
    if (pendingInterval) {
      clearInterval(pendingInterval);
      this.botCheckIntervals.delete(client.id);
    }

    const room = this.gameService.removePlayer(client.id);
    if (room) {
      this.server.to(room.id).emit('opponentDisconnected', {
        message: 'Tu rival se desconectó.',
      });
    }
  }

  @SubscribeMessage('guessLetter')
  handleGuessLetter(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { letter: string },
  ) {
    console.log(`Letra recibida de ${client.id}: ${data.letter}`);
    this.gameService.guessLetter(client.id, data.letter);
    const room = this.gameService.getRoomByPlayerId(client.id);
    console.log(`Sala encontrada: ${room?.id}`);
    if (room) this.emitStateToRoom(room.id);
  }

  private emitStateToRoom(roomId: string): void {
    const room = this.gameService.getRoomById(roomId);
    if (!room) return;

    for (const player of room.players) {
      if (player.isBot) continue;
      const state = this.gameService.buildGameState(room, player.id);
      this.server.to(player.id).emit('gameUpdate', state);
      if (state.gameOver) {
        this.server.to(player.id).emit('gameOver', state);
      }
    }
  }
}