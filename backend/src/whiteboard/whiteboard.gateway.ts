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


  @SubscribeMessage('draw-segment')
  handleDrawSegment(
    @MessageBody() data: any,
    @ConnectedSocket() client: Socket
  ) {
    client.to(data.roomID).emit('receive-segment', data);
  }


  @SubscribeMessage('stroke-complete')
  handleStrokeComplete(
    @MessageBody() data: { roomID: string; stroke: any[] },
    @ConnectedSocket() client: Socket
  ) {
    this.server.to(data.roomID).emit('stroke-added', {
      stroke: data.stroke,
      senderId: client.id,
    });
  }



  @SubscribeMessage('clear-board')
  handleClearBoard(
    @MessageBody() data: { roomID: string },
    @ConnectedSocket() client: Socket
  ) {
    // console.log(`CLEAR BOARD requested for room ${data.roomID}`);

    this.server.to(data.roomID).emit('board-cleared');
  }

  @SubscribeMessage('undo')
  handleUndo(
    @MessageBody() data: { roomID: string },
    @ConnectedSocket() client: Socket) {
    // console.log(`UNDO requested for room ${data.roomID}`);
    this.server.to(data.roomID).emit('undo-action');
  }
  @SubscribeMessage('redo')
  handleRedo(
    @MessageBody() data: { roomID: string },
    @ConnectedSocket() client: Socket) {
    // console.log(`REDO requested for room ${data.roomID}`);
    this.server.to(data.roomID).emit('redo-action');
  }
  @SubscribeMessage('add-text')
  handleAddText(
    @MessageBody() data: { roomID: string; textData: any },
    @ConnectedSocket() client: Socket
  ) {
    this.server.to(data.roomID).emit('text-added', {
      textData: data.textData,
      senderId: client.id,
    });
  }

  @SubscribeMessage('update-text')
  handleUpdateText(
    @MessageBody() data: { roomID: string; textId: string; newText: string },
    @ConnectedSocket() client: Socket
  ) {
    this.server.to(data.roomID).emit('text-updated', {
      textId: data.textId,
      newText: data.newText,
      senderId: client.id,
    });
  }

  @SubscribeMessage('move-text')
  handleMoveText(
    @MessageBody() data: { roomID: string; textId: string; x: number; y: number },
    @ConnectedSocket() client: Socket
  ) {
    this.server.to(data.roomID).emit('text-moved', {
      textId: data.textId,
      x: data.x,
      y: data.y,
      senderId: client.id,
    });
  }


}
