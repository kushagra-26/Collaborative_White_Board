import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Room } from './rooms.entity';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private roomRepo: Repository<Room>,
  ) {}

  async createRoom(userId: number) {
    // Generate random room ID
    const roomId = randomBytes(4).toString('hex');

    const room = this.roomRepo.create({
      roomId,
      createdBy: userId,
    });

    return this.roomRepo.save(room);
  }
}
