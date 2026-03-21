import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { sendEmail } from '../lib/email';

// GET /api/applications
export const getApplications = async (req: AuthRequest, res: Response): Promise<void> => {
  const { status, zona, page = '1', limit = '20', search } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  // COMMUNITY_SUPERVISOR can only see their zone
  const zoneFilter = req.user?.role === 'COMMUNITY_SUPERVISOR'
    ? { zonaPersonaCuidada: { contains: req.user.zonaAsignada ?? '', mode: 'insensitive' as const } }
    : zona ? { zonaPersonaCuidada: { contains: zona as string, mode: 'insensitive' as const } } : {};

  const where = {
    ...zoneFilter,
    ...(status ? { status: status as string } : {}),
    ...(search ? {
      OR: [
        { nombre: { contains: search as string, mode: 'insensitive' as const } },
        { apellido: { contains: search as string, mode: 'insensitive' as const } },
        { email: { contains: search as string, mode: 'insensitive' as const } },
      ]
    } : {})
  };

  const [data, total] = await Promise.all([
    prisma.application.findMany({ where, skip, take: Number(limit), orderBy: { createdAt: 'desc' } }),
    prisma.application.count({ where }),
  ]);

  res.json({ data, total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) });
};

// GET /api/applications/:id
export const getApplication = async (req: AuthRequest, res: Response): Promise<void> => {
  const app = await prisma.application.findUnique({ where: { id: req.params.id }, include: { location: true } });
  if (!app) { res.status(404).json({ error: 'No encontrada' }); return; }
  res.json(app);
};

// POST /api/applications  (public — form submission)
export const createApplication = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const app = await prisma.application.create({ data: req.body });
    res.status(201).json(app);
  } catch (e) {
    res.status(400).json({ error: 'Error al crear solicitud', detail: String(e) });
  }
};

// PATCH /api/applications/:id
export const updateApplication = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const app = await prisma.application.update({ where: { id: req.params.id }, data: req.body });
    res.json(app);
  } catch {
    res.status(404).json({ error: 'No encontrada' });
  }
};

// PATCH /api/applications/bulk  — bulk approve / reject
export const bulkUpdateApplications = async (req: AuthRequest, res: Response): Promise<void> => {
  const { ids, status, adminNotes } = req.body;
  if (!Array.isArray(ids) || !status) {
    res.status(400).json({ error: 'ids (array) y status son requeridos' });
    return;
  }
  const dateField = status === 'APPROVED' ? { approvedAt: new Date() }
    : status === 'REJECTED' ? { rejectedAt: new Date() }
    : status === 'INVITE_SENT' ? { inviteSentAt: new Date(), inviteSentBy: req.user?.userId }
    : {};

  const result = await prisma.application.updateMany({
    where: { id: { in: ids } },
    data: { status, ...(adminNotes ? { adminNotes } : {}), ...dateField },
  });

  // Enviar correos según el estado y la plantilla
  try {
    const appsToContact = await prisma.application.findMany({
      where: { id: { in: ids } },
      select: { email: true, nombre: true }
    });

    let motivo = null;
    if (status === 'REJECTED') motivo = 'RECHAZO';
    if (status === 'APPROVED') motivo = 'APROBACION';
    if (status === 'INVITE_SENT') motivo = 'BIENVENIDA';

    if (motivo) {
        const template = await prisma.emailTemplate.findUnique({ where: { motivo } });
        if (template) {
            for (const app of appsToContact) {
                // Reemplazamos {nombre} por el nombre real de la persona
                const body = template.body.replace(/\{nombre\}/g, app.nombre);
                await sendEmail(app.email, template.subject, body);
            }
        } else {
            console.warn(`[Email] Plantilla para ${motivo} no encontrada. No se enviaron correos.`);
        }
    }
  } catch (error) {
    console.error('[Email] Error al procesar correos masivos:', error);
  }

  res.json({ updated: result.count });
};

// DELETE /api/applications/:id  (admin only)
export const deleteApplication = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await prisma.application.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'No encontrada' });
  }
};
