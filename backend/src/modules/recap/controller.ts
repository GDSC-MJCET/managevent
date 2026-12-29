import type { NextFunction, Request, Response } from 'express'
import { ApiError } from '../../lib/errors.js'
import { parseOptionalAuth } from '../../middleware/auth.js'
import { techLinkService } from './links.service.js'
import { recapService } from './recap.service.js'
import {
  IdParamSchema,
  type CreateTechLinkBody,
  type PublishRecapBody,
  type UpdateTechLinkBody,
} from './schema.js'

function parseIdParam(req: Request, label: string): string {
  const parsed = IdParamSchema.safeParse(req.params)
  if (!parsed.success) {
    throw new ApiError('VALIDATION', `Invalid ${label}`)
  }
  return parsed.data.id
}

function getCallerId(req: Request): string {
  if (!req.user?.id) {
    throw new ApiError('UNAUTHENTICATED', 'Authentication required')
  }
  return req.user.id
}

// ── AD-03: Technical Links Controllers ──────────────────────────────────────

export async function postTechLink(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = parseIdParam(req, 'event ID')
    const callerId = getCallerId(req)
    const body = req.body as CreateTechLinkBody
    const data = await techLinkService.createTechLink(eventId, callerId, body)
    res.status(201).json({ ok: true, data, error: null })
  } catch (err) {
    next(err)
  }
}

export async function patchTechLink(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const linkId = parseIdParam(req, 'link ID')
    const callerId = getCallerId(req)
    const body = req.body as UpdateTechLinkBody
    const data = await techLinkService.updateTechLink(linkId, callerId, body)
    res.status(200).json({ ok: true, data, error: null })
  } catch (err) {
    next(err)
  }
}

export async function deleteTechLink(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const linkId = parseIdParam(req, 'link ID')
    const callerId = getCallerId(req)
    const data = await techLinkService.deleteTechLink(linkId, callerId)
    res.status(200).json({ ok: true, data, error: null })
  } catch (err) {
    next(err)
  }
}

// ── AD-04: Recap Controllers ────────────────────────────────────────────────

export async function getEventRecap(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = parseIdParam(req, 'event ID')
    parseOptionalAuth(req)
    const data = await recapService.getEventRecap(eventId, req.user?.id)
    res.status(200).json({ ok: true, data, error: null })
  } catch (err) {
    next(err)
  }
}

export async function patchRecapPublish(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = parseIdParam(req, 'event ID')
    const callerId = getCallerId(req)
    const body = req.body as PublishRecapBody
    const data = await recapService.setRecapPublished(
      eventId,
      callerId,
      body.published,
    )
    res.status(200).json({ ok: true, data, error: null })
  } catch (err) {
    next(err)
  }
}
