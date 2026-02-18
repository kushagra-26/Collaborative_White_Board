import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class WhiteboardGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log("Client connected:", client.id);

    client.onAny((event, ...args) => {
      console.log("EVENT RECEIVED:", event, args);
    });
  }

  handleDisconnect(client: Socket) {
    console.log("Client disconnected", client.id);
  }

  @SubscribeMessage('join-room')
  handleJoinRoom(
    @MessageBody() data: { roomID: string },
    @ConnectedSocket() client: Socket
  ) {
    client.join(data.roomID);
    console.log(`Client ${client.id} joined room ${data.roomID}`);
  }

  @SubscribeMessage('draw')
  handleDraw(
    @MessageBody()
    data: {
      roomID: string;
      x: number;
      y: number;
      prevX: number;
      prevY: number;
      color: string;
      size: number;
    },
    @ConnectedSocket() client: Socket
  ) {
    client.to(data.roomID).emit('receive-draw', data);
  }

  @SubscribeMessage('clear-board')
  handleClearBoard(
    @MessageBody() data: { roomID: string },
    @ConnectedSocket() client: Socket
  ) {
    console.log(`CLEAR BOARD requested for room ${data.roomID}`);

    this.server.to(data.roomID).emit('board-cleared');
  }

  @SubscribeMessage('undo')
  handleUndo(
    @MessageBody() data: {roomID:string},
    @ConnectedSocket() client:Socket){
       console.log(`UNDO requested for room ${data.roomID}`);
       this.server.to(data.roomID).emit('undo-action');
    }
     @SubscribeMessage('redo')
  handleRedo(
    @MessageBody() data: {roomID:string},
    @ConnectedSocket() client:Socket){
       console.log(`REDO requested for room ${data.roomID}`);
       this.server.to(data.roomID).emit('redo-action');
    }
}
