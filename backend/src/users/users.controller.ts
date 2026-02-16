import { Body, Controller, Post } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
    constructor(private usersService: UsersService) { }


    //  http://localhost:3000/users/signup
    @Post('signup')
    async signup(
        @Body() body: { name: string; email: string; password: string },
    ) {
        const { name, email, password } = body;
        return this.usersService.createUser(name, email, password);

    }
}


