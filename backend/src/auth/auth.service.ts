import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  private firmar(user: { id: string; email: string; nombre: string }) {
    return this.jwt.sign({ sub: user.id, email: user.email, nombre: user.nombre });
  }

  async register(dto: RegisterDto) {
    const existe = await this.users.findByEmail(dto.email);
    if (existe) {
      throw new BadRequestException('Ese correo ya está registrado');
    }

    const hash = await bcrypt.hash(dto.password, 10);
    const user = await this.users.create({
      nombre: dto.nombre.trim(),
      email: dto.email.toLowerCase().trim(),
      password: hash,
    });

    const perfil = { id: user.id, email: user.email, nombre: user.nombre };
    return { token: this.firmar(perfil), user: perfil };
  }

  async login(dto: LoginDto) {
    const user = await this.users.findByEmail(dto.email, true);
    if (!user) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    const ok = await bcrypt.compare(dto.password, user.password);
    if (!ok) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }

    const perfil = { id: user.id, email: user.email, nombre: user.nombre };
    return { token: this.firmar(perfil), user: perfil };
  }

  async perfil(userId: string) {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }
    return { id: user.id, email: user.email, nombre: user.nombre };
  }
}
