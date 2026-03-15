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
          const humanPlayer = room.players.find(p => !p.isBot)!;
          const botPlayer = room.players.find(p => p.isBot)!;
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

    } else if (result.status === 'playing' && result.room) {
      const room = result.room;
      const [player1, player2] = room.players;

      const waitingSocket = this.server.sockets.sockets.get(player1.id);
      waitingSocket?.join(room.id);
      client.join(room.id);

      const stateP1 = this.gameService.buildGameState(room, player1.id);
      const stateP2 = this.gameService.buildGameState(room, player2.id);

      waitingSocket?.emit('gameStart', {
        ...stateP1,
        playerName: player1.name,
        opponentName: player2.name,
        wordLength: player1.word.length,
      });

      client.emit('gameStart', {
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
    this.gameService.guessLetter(client.id, data.letter);
    const room = this.gameService.getRoomByPlayerId(client.id);
    if (room) this.emitStateToRoom(room.id);
  }

  private emitStateToRoom(roomId: string): void {
    const room = [...(this.gameService as any).rooms.values()]
      .find((r: any) => r.id === roomId);
    if (!room) return;

    for (const player of room.players) {
      if (player.isBot) continue;
      const socket = this.server.sockets.sockets.get(player.id);
      const state = this.gameService.buildGameState(room, player.id);
      socket?.emit('gameUpdate', state);
      if (state.gameOver) {
        socket?.emit('gameOver', state);
      }
    }
  }
}