import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from 'src/users/users.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
    ) {}

    async login(email:string , password:string){
        const user = await this.usersService['userRepository'].findOne({
            where: {email},
        });
        if(!user){
            throw new Error("User not found")
        }
        const isMatch =  await bcrypt.compare(password , user.password)

        if(!isMatch){
            throw new Error ("Invalid password")

        }

        const payload = { userId: user.id, email: user.email };
        const token = this.jwtService.sign(payload);

        return {
            message: "Login successful",
            token
        }
    }
}
