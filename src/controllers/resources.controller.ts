import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';

// LOCATIONS (ABM)
export const getLocations = async (_req: Request, res: Response) => {
  const locations = await prisma.location.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  res.json(locations);
};

export const createLocation = async (req: Request, res: Response) => {
  try {
    const loc = await prisma.location.create({ data: req.body });
    res.status(201).json(loc);
  } catch { res.status(400).json({ error: 'Error al crear location' }); }
};

export const updateLocation = async (req: Request, res: Response) => {
  try {
    const loc = await prisma.location.update({ where: { id: req.params.id }, data: req.body });
    res.json(loc);
  } catch { res.status(404).json({ error: 'No encontrada' }); }
};

export const deleteLocation = async (req: Request, res: Response) => {
  try {
    await prisma.location.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.status(204).send();
  } catch { res.status(404).json({ error: 'No encontrada' }); }
};

// EMAIL TEMPLATES (ABM)
export const getEmailTemplates = async (_req: Request, res: Response) => {
  const templates = await prisma.emailTemplate.findMany({ orderBy: { motivo: 'asc' } });
  res.json(templates);
};

export const upsertEmailTemplate = async (req: Request, res: Response) => {
  const { motivo, subject, body } = req.body;
  const template = await prisma.emailTemplate.upsert({
    where: { motivo },
    update: { subject, body },
    create: { motivo, subject, body },
  });
  res.json(template);
};

// PRESS ARTICLES (ABM)
export const getPressArticles = async (_req: Request, res: Response) => {
  const articles = await prisma.pressArticle.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' } });
  res.json(articles);
};

export const createPressArticle = async (req: Request, res: Response) => {
  try {
    const article = await prisma.pressArticle.create({ data: req.body });
    res.status(201).json(article);
  } catch { res.status(400).json({ error: 'Error al crear artículo' }); }
};

export const updatePressArticle = async (req: Request, res: Response) => {
  try {
    const article = await prisma.pressArticle.update({ where: { id: req.params.id }, data: req.body });
    res.json(article);
  } catch { res.status(404).json({ error: 'No encontrado' }); }
};

export const deletePressArticle = async (req: Request, res: Response) => {
  try {
    await prisma.pressArticle.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.status(204).send();
  } catch { res.status(404).json({ error: 'No encontrado' }); }
};

// WEBINARS
export const getWebinars = async (_req: Request, res: Response) => {
  const webs = await prisma.webinar.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(webs);
};

export const createWebinar = async (req: Request, res: Response) => {
  const web = await prisma.webinar.create({ data: req.body });
  res.status(201).json(web);
};

export const updateWebinar = async (req: Request, res: Response) => {
  try {
    const web = await prisma.webinar.update({ where: { id: req.params.id }, data: req.body });
    res.json(web);
  } catch { res.status(404).json({ error: 'No encontrado' }); }
};

export const deleteWebinar = async (req: Request, res: Response) => {
  try {
    await prisma.webinar.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch { res.status(404).json({ error: 'No encontrado' }); }
};

// ANNOUNCEMENTS
export const getAnnouncements = async (_req: Request, res: Response) => {
  const anns = await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(anns);
};

export const getAnnouncement = async (req: Request, res: Response) => {
  try {
    const ann = await prisma.announcement.findUniqueOrThrow({ where: { id: req.params.id } });
    res.json(ann);
  } catch {
    res.status(404).json({ error: 'No encontrado' });
  }
};

export const createAnnouncement = async (req: Request, res: Response) => {
  const ann = await prisma.announcement.create({ data: req.body });
  res.status(201).json(ann);
};

export const updateAnnouncement = async (req: Request, res: Response) => {
  try {
    const ann = await prisma.announcement.update({ where: { id: req.params.id }, data: req.body });
    res.json(ann);
  } catch { res.status(404).json({ error: 'No encontrado' }); }
};

export const deleteAnnouncement = async (req: Request, res: Response) => {
  try {
    await prisma.announcement.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch { res.status(404).json({ error: 'No encontrado' }); }
};

// USERS (admin management)
export const getUsers = async (_req: Request, res: Response) => {
  const users = await prisma.user.findMany({
    select: { id: true, username: true, email: true, role: true, nombre: true, apellido: true, zonaAsignada: true, createdAt: true }
  });
  res.json(users);
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const { password, ...data } = req.body;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    if (password) { const bcrypt = require('bcrypt'); data.passwordHash = await bcrypt.hash(password, 10); }
    const user = await prisma.user.update({ where: { id: req.params.id }, data });
    res.json(user);
  } catch { res.status(404).json({ error: 'No encontrado' }); }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    await prisma.user.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch { res.status(404).json({ error: 'No encontrado' }); }
};
