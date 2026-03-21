import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendEmail = async (to: string, subject: string, html: string) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"Cuidar a nuestros padres" <no-reply@cuidar.org>',
      to,
      subject,
      html,
    });
    console.log(`[Email] Mensaje enviado: ${info.messageId}`);
  } catch (error) {
    console.error(`[Email] Error enviando correo a ${to}:`, error);
  }
};
