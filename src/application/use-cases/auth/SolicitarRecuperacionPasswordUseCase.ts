import jwt from 'jsonwebtoken';
import { ENV } from '../../../config/env.js';
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository.js';
import { IEmailService } from '../../services/IEmailService.js';
import { OlvidePasswordDTO } from '../../dtos/auth.dto.js';

export class SolicitarRecuperacionPasswordUseCase {
  constructor(
    private usuarioRepository: IUsuarioRepository,
    private emailService: IEmailService
  ) {}

  async ejecutar(dto: OlvidePasswordDTO): Promise<void> {
    const emailLimpio = dto.email.trim().toLowerCase();

    const usuario = await this.usuarioRepository.buscarPorEmail(emailLimpio);
    if (!usuario || usuario.estaEliminado() || !usuario.estaHabilitado()) {
      return;
    }

    const token = jwt.sign(
      { id: usuario.id, tipo: 'recuperacion_password' },
      ENV.JWT_SECRET + usuario.password_hash,
      { expiresIn: '15m' }
    );

    let baseUrl = ENV.APP_URL;
    while (baseUrl.endsWith('/')) {
      baseUrl = baseUrl.slice(0, -1);
    }
    const urlConfirmacion = `${baseUrl}/api/auth/confirmar-recuperacion?token=${encodeURIComponent(token)}`;

    await this.emailService.enviarSolicitudRecuperacion({
      nombre: usuario.nombre,
      email: usuario.email,
      urlConfirmacion,
    });
  }
}
