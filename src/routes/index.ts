import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import * as apps from '../controllers/applications.controller';
import * as res from '../controllers/resources.controller';
import * as whatsapp from '../controllers/whatsapp.controller';
import { authenticate, requireAdmin, requireAdminOrSupervisor } from '../middleware/auth';

const router = Router();

// ── AUTH ────────────────────────────────────────────────────
router.post('/auth/login', auth.login);
router.post('/auth/register', authenticate, requireAdmin, auth.register);
router.post('/auth/forgot-password', auth.forgotPassword);
router.post('/auth/reset-password', auth.resetPassword);
router.get('/auth/me', authenticate, auth.me);

// ── APPLICATIONS ────────────────────────────────────────────
router.get('/applications', authenticate, requireAdminOrSupervisor, apps.getApplications);
router.get('/applications/:id', authenticate, requireAdminOrSupervisor, apps.getApplication);
router.post('/applications', apps.createApplication); // public: form submission
router.patch('/applications/bulk', authenticate, requireAdminOrSupervisor, apps.bulkUpdateApplications);
router.patch('/applications/:id', authenticate, requireAdminOrSupervisor, apps.updateApplication);
router.delete('/applications/:id', authenticate, requireAdmin, apps.deleteApplication);

// ── LOCATIONS (ABM) ─────────────────────────────────────────
router.get('/locations', res.getLocations); // public for form selects
router.post('/locations', authenticate, requireAdmin, res.createLocation);
router.patch('/locations/:id', authenticate, requireAdmin, res.updateLocation);
router.delete('/locations/:id', authenticate, requireAdmin, res.deleteLocation);

// ── WHATSAPP GROUPS ─────────────────────────────────────────
router.get('/whatsapp-groups', authenticate, requireAdminOrSupervisor, whatsapp.getWhatsAppGroups);
router.get('/whatsapp-groups/:id', authenticate, requireAdminOrSupervisor, whatsapp.getWhatsAppGroup);
router.post('/whatsapp-groups', authenticate, requireAdmin, whatsapp.createWhatsAppGroup);
router.patch('/whatsapp-groups/:id', authenticate, requireAdmin, whatsapp.updateWhatsAppGroup);
router.delete('/whatsapp-groups/:id', authenticate, requireAdmin, whatsapp.deleteWhatsAppGroup);
router.post('/whatsapp-groups/:id/assign-locations', authenticate, requireAdmin, whatsapp.assignLocationsToGroup);
router.delete('/whatsapp-groups/:id/unassign-location/:locationId', authenticate, requireAdmin, whatsapp.unassignLocationFromGroup);
router.patch('/whatsapp-groups/bulk-update-url', authenticate, requireAdmin, whatsapp.bulkUpdateWhatsAppUrl);
router.get('/locations/:id/whatsapp-groups', authenticate, requireAdminOrSupervisor, whatsapp.getLocationWhatsAppGroups);

// ── EMAIL TEMPLATES (ABM) ───────────────────────────────────
router.get('/email-templates', authenticate, requireAdmin, res.getEmailTemplates);
router.post('/email-templates', authenticate, requireAdmin, res.upsertEmailTemplate);

// ── PRESS ARTICLES (ABM) ────────────────────────────────────
router.get('/press', res.getPressArticles); // public
router.post('/press', authenticate, requireAdmin, res.createPressArticle);
router.patch('/press/:id', authenticate, requireAdmin, res.updatePressArticle);
router.delete('/press/:id', authenticate, requireAdmin, res.deletePressArticle);

// ── WEBINARS ─────────────────────────────────────────────────
router.get('/webinars', res.getWebinars); // public
router.post('/webinars', authenticate, requireAdmin, res.createWebinar);
router.patch('/webinars/:id', authenticate, requireAdmin, res.updateWebinar);
router.delete('/webinars/:id', authenticate, requireAdmin, res.deleteWebinar);

// ── ANNOUNCEMENTS ────────────────────────────────────────────
router.get('/announcements', res.getAnnouncements); // public
router.get('/announcements/:id', res.getAnnouncement); // public
router.post('/announcements', authenticate, requireAdmin, res.createAnnouncement);
router.patch('/announcements/:id', authenticate, requireAdmin, res.updateAnnouncement);
router.delete('/announcements/:id', authenticate, requireAdmin, res.deleteAnnouncement);

// ── USERS (admin management) ─────────────────────────────────
router.get('/users', authenticate, requireAdmin, res.getUsers);
router.patch('/users/:id', authenticate, requireAdmin, res.updateUser);
router.delete('/users/:id', authenticate, requireAdmin, res.deleteUser);

export default router;
