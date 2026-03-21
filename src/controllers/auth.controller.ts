import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { signToken } from '../lib/jwt';
import { sendEmail } from '../lib/email';

// POST /api/auth/login
export const login = async (req: Request, res: Response): Promise<void> => {
  const { identifier, password } = req.body; // identifier = username OR email
  if (!identifier || !password) {
    res.status(400).json({ error: 'Identificador y contraseña requeridos' });
    return;
  }
  try {
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier.toLowerCase() }, { username: identifier }],
      },
    });
    if (!user) { res.status(401).json({ error: 'Credenciales inválidas' }); return; }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) { res.status(401).json({ error: 'Credenciales inválidas' }); return; }

    const token = signToken({ userId: user.id, role: user.role, zonaAsignada: user.zonaAsignada });
    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email, role: user.role, nombre: user.nombre, apellido: user.apellido }
    });
  } catch (e) {
    res.status(500).json({ error: 'Error interno' });
  }
};

// POST /api/auth/register  (solo ADMIN puede crear usuarios)
export const register = async (req: Request, res: Response): Promise<void> => {
  const { username, email, password, role, nombre, apellido, zonaAsignada } = req.body;
  if (!username || !email || !password || !nombre || !apellido) {
    res.status(400).json({ error: 'Campos requeridos: username, email, password, nombre, apellido' });
    return;
  }
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { username, email: email.toLowerCase(), passwordHash, role: role || 'MEMBER', nombre, apellido, zonaAsignada },
    });
    res.status(201).json({ id: user.id, username: user.username, email: user.email, role: user.role });
  } catch (e: unknown) {
    const msg = (e as { code?: string }).code === 'P2002' ? 'El username o email ya existe' : 'Error al crear usuario';
    res.status(409).json({ error: msg });
  }
};

// POST /api/auth/forgot-password
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;
  if (!email) { res.status(400).json({ error: 'Email requerido' }); return; }
  try {
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    // Always return 200 to avoid user enumeration
    if (!user) { res.json({ message: 'Si el email existe, recibirás un correo.' }); return; }
    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 1000 * 60 * 60); // 1 hour
    await prisma.user.update({
      where: { id: user.id },
      data: { resetPasswordToken: token, resetPasswordExpires: expires },
    });
    
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
    const html = `
      <h2>Recuperación de Contraseña</h2>
      <p>Has solicitado restablecer tu contraseña. Haz clic en el siguiente enlace para crear una nueva:</p>
      <a href="${resetUrl}">${resetUrl}</a>
      <p><em>Este enlace es válido por 1 hora. Si no solicitaste este cambio, puedes ignorar este correo.</em></p>
    `;
    await sendEmail(user.email, 'Restablecimiento de Contraseña', html);
    
    res.json({ message: 'Si el email existe, recibirás un correo.' });
  } catch (error) {
    console.error('[Auth] Error en forgot-password:', error);
    res.status(500).json({ error: 'Error interno' });
  }
};

// POST /api/auth/reset-password
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) { res.status(400).json({ error: 'Token y nueva contraseña requeridos' }); return; }
  try {
    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpires: { gt: new Date() },
      },
    });
    if (!user) { res.status(400).json({ error: 'Token inválido o expirado' }); return; }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetPasswordToken: null, resetPasswordExpires: null },
    });
    res.json({ message: 'Contraseña actualizada correctamente' });
  } catch {
    res.status(500).json({ error: 'Error interno' });
  }
};

// GET /api/auth/me
export const me = async (req: Request & { user?: { userId: string } }, res: Response): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: { id: true, username: true, email: true, role: true, nombre: true, apellido: true, zonaAsignada: true }
    });
    if (!user) { res.status(404).json({ error: 'Usuario no encontrado' }); return; }
    res.json(user);
  } catch {
    res.status(500).json({ error: 'Error interno' });
  }
};
