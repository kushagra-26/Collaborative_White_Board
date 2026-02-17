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
    console.log("Client disconnected", client.id)
  }

  @SubscribeMessage('join-room')
  handleJoinRoom(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket
  ) {
    client.join(data.roomId)
    console.log(`Client ${client.id} joined room ${data.roomId}`)
  }
  @SubscribeMessage('draw')
  handleDraw(
    @MessageBody()
    data: {
      roomId: string;
      x: number;
      y: number;
      prevX: number;
      prevY: number;
      color: string;
      size: number;
    },
    @ConnectedSocket() client: Socket
  ) {
    client.to(data.roomId).emit('receive-draw', data);
  }
}
