import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  estado() {
    // Sin MONGODB_URI la API usa una base de datos en memoria (modo demostración).
    const modoDemo = !(process.env.MONGODB_URI || '').trim();
    return { ok: true, fecha: new Date().toISOString(), modoDemo };
  }
}
