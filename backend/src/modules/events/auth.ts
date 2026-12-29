import type { NextFunction, Request, Response } from 'express'
import { parseOptionalAuth, type AuthUser } from '../../middleware/auth.js'
import { ApiError } from '../../lib/errors.js'

/** For public routes: sets req.user when a valid token is sent, never rejects. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  parseOptionalAuth(req)
  next()
}

/** The signed-in user, for handlers that run after requireAuth. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new ApiError('UNAUTHENTICATED', 'Authentication required')
  return req.user
}
