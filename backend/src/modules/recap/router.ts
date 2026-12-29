import { Router } from 'express'
import {
  requireAuth,
  requireClubOwner,
  requireRole,
} from '../../middleware/auth.js'
import { validateBody } from '../../middleware/validate.js'
import {
  deleteTechLink,
  getEventRecap,
  patchRecapPublish,
  patchTechLink,
  postTechLink,
} from './controller.js'
import {
  CreateTechLinkBodySchema,
  PublishRecapBodySchema,
  UpdateTechLinkBodySchema,
} from './schema.js'

export const recapRouter: Router = Router()

// ── AD-03: Technical Links ──────────────────────────────────────────────────
recapRouter.post(
  '/events/:id/links',
  requireAuth,
  requireRole('club_admin', 'super_admin'),
  requireClubOwner,
  validateBody(CreateTechLinkBodySchema),
  postTechLink,
)

recapRouter.patch(
  '/links/:id',
  requireAuth,
  requireRole('club_admin', 'super_admin'),
  validateBody(UpdateTechLinkBodySchema),
  patchTechLink,
)

recapRouter.delete(
  '/links/:id',
  requireAuth,
  requireRole('club_admin', 'super_admin'),
  deleteTechLink,
)

// ── AD-04: Recap Aggregation & Publish ──────────────────────────────────────
recapRouter.get('/events/:id/recap', getEventRecap)

recapRouter.patch(
  '/events/:id/recap/publish',
  requireAuth,
  requireRole('club_admin', 'super_admin'),
  requireClubOwner,
  validateBody(PublishRecapBodySchema),
  patchRecapPublish,
)
