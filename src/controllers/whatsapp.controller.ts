import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

// GET /api/whatsapp-groups - Listar todos los grupos
export const getWhatsAppGroups = async (_req: Request, res: Response) => {
  const groups = await prisma.whatsAppGroup.findMany({
    where: { isActive: true },
    include: {
      locations: {
        include: {
          location: {
            select: { id: true, name: true, type: true }
          }
        }
      },
      _count: {
        select: { locations: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
  res.json(groups);
};

// GET /api/whatsapp-groups/:id - Obtener un grupo específico
export const getWhatsAppGroup = async (req: Request, res: Response) => {
  try {
    const group = await prisma.whatsAppGroup.findUniqueOrThrow({
      where: { id: req.params.id },
      include: {
        locations: {
          include: {
            location: true
          },
          orderBy: { priority: 'asc' }
        }
      }
    });
    res.json(group);
  } catch {
    res.status(404).json({ error: 'Grupo no encontrado' });
  }
};

// POST /api/whatsapp-groups - Crear nuevo grupo
export const createWhatsAppGroup = async (req: AuthRequest, res: Response) => {
  try {
    const { name, url, capacity, notes } = req.body;
    
    if (!name || !url) {
      res.status(400).json({ error: 'Nombre y URL son requeridos' });
      return;
    }

    const group = await prisma.whatsAppGroup.create({
      data: {
        name,
        url,
        capacity: capacity || 1000,
        notes
      }
    });
    
    res.status(201).json(group);
  } catch (error) {
    res.status(400).json({ error: 'Error al crear grupo de WhatsApp' });
  }
};

// PATCH /api/whatsapp-groups/:id - Actualizar grupo
export const updateWhatsAppGroup = async (req: AuthRequest, res: Response) => {
  try {
    const { name, url, capacity, currentSize, notes, isActive } = req.body;
    
    const group = await prisma.whatsAppGroup.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(url !== undefined && { url }),
        ...(capacity !== undefined && { capacity }),
        ...(currentSize !== undefined && { currentSize }),
        ...(notes !== undefined && { notes }),
        ...(isActive !== undefined && { isActive })
      }
    });
    
    res.json(group);
  } catch {
    res.status(404).json({ error: 'Grupo no encontrado' });
  }
};

// DELETE /api/whatsapp-groups/:id - Desactivar grupo
export const deleteWhatsAppGroup = async (req: Request, res: Response) => {
  try {
    await prisma.whatsAppGroup.update({
      where: { id: req.params.id },
      data: { isActive: false }
    });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Grupo no encontrado' });
  }
};

// POST /api/whatsapp-groups/:id/assign-locations - Asignar ubicaciones a un grupo
export const assignLocationsToGroup = async (req: AuthRequest, res: Response) => {
  try {
    const { locationIds, priority } = req.body;
    const groupId = req.params.id;
    const adminEmail = (req.user as any)?.email || 'system';

    if (!Array.isArray(locationIds) || locationIds.length === 0) {
      res.status(400).json({ error: 'locationIds debe ser un array no vacío' });
      return;
    }

    // Verificar que el grupo existe
    await prisma.whatsAppGroup.findUniqueOrThrow({ where: { id: groupId } });

    // Crear las asignaciones
    const assignments = await Promise.all(
      locationIds.map(locationId =>
        prisma.locationWhatsAppGroup.upsert({
          where: {
            locationId_whatsappGroupId: {
              locationId,
              whatsappGroupId: groupId
            }
          },
          create: {
            locationId,
            whatsappGroupId: groupId,
            priority: priority || 1,
            assignedBy: adminEmail
          },
          update: {
            priority: priority || 1,
            assignedBy: adminEmail
          }
        })
      )
    );

    res.json({ assigned: assignments.length, assignments });
  } catch (error) {
    res.status(400).json({ error: 'Error al asignar ubicaciones' });
  }
};

// DELETE /api/whatsapp-groups/:id/unassign-location/:locationId - Desasignar ubicación
export const unassignLocationFromGroup = async (req: Request, res: Response) => {
  try {
    await prisma.locationWhatsAppGroup.delete({
      where: {
        locationId_whatsappGroupId: {
          locationId: req.params.locationId,
          whatsappGroupId: req.params.id
        }
      }
    });
    res.status(204).send();
  } catch {
    res.status(404).json({ error: 'Asignación no encontrada' });
  }
};

// PATCH /api/whatsapp-groups/bulk-update-url - Actualizar URL masivamente
export const bulkUpdateWhatsAppUrl = async (req: AuthRequest, res: Response) => {
  try {
    const { groupId, newUrl } = req.body;

    if (!groupId || !newUrl) {
      res.status(400).json({ error: 'groupId y newUrl son requeridos' });
      return;
    }

    // Actualizar el grupo
    const updated = await prisma.whatsAppGroup.update({
      where: { id: groupId },
      data: { url: newUrl }
    });

    // Obtener todas las ubicaciones afectadas
    const affectedLocations = await prisma.locationWhatsAppGroup.findMany({
      where: { whatsappGroupId: groupId },
      include: { location: { select: { name: true } } }
    });

    res.json({
      message: 'URL actualizada correctamente',
      group: updated,
      affectedLocations: affectedLocations.length,
      locations: affectedLocations.map((l: any) => l.location.name)
    });
  } catch (error) {
    res.status(400).json({ error: 'Error al actualizar URL' });
  }
};

// GET /api/locations/:id/whatsapp-groups - Obtener grupos de una ubicación
export const getLocationWhatsAppGroups = async (req: Request, res: Response) => {
  try {
    const groups = await prisma.locationWhatsAppGroup.findMany({
      where: { locationId: req.params.id },
      include: {
        whatsappGroup: true
      },
      orderBy: { priority: 'asc' }
    });
    
    res.json(groups.map((g: any) => ({
      ...g.whatsappGroup,
      priority: g.priority,
      assignedAt: g.assignedAt,
      assignedBy: g.assignedBy
    })));
  } catch {
    res.status(404).json({ error: 'Ubicación no encontrada' });
  }
};
