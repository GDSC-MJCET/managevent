import { Router } from 'express'
import { createDoubtBody, listDoubtsQuery, moderateDoubtBody } from './doubts.contracts.js'
import { createDoubt, listDoubts, moderateDoubt, voteDoubt } from './doubts.service.js'
import { idParams } from './events.contracts.js'
import { requireAuth } from '../../middleware/auth.js'
import { currentUser } from './auth.js'
import { ok, parse } from './http.js'

/** Mounted at /api through the module router in index.ts. */
export const doubtsRouter = Router()

doubtsRouter.post('/events/:id/doubts', requireAuth, async (req, res) => {
  const { id } = parse(idParams, req.params)
  const body = parse(createDoubtBody, req.body)
  res.status(201).json(ok(await createDoubt(id, currentUser(req), body)))
})

doubtsRouter.get('/events/:id/doubts', requireAuth, async (req, res) => {
  const { id } = parse(idParams, req.params)
  const query = parse(listDoubtsQuery, req.query)
  res.json(ok(await listDoubts(id, currentUser(req), query)))
})

doubtsRouter.post('/doubts/:id/vote', requireAuth, async (req, res) => {
  const { id } = parse(idParams, req.params)
  res.json(ok(await voteDoubt(id, currentUser(req))))
})

doubtsRouter.patch('/doubts/:id', requireAuth, async (req, res) => {
  const { id } = parse(idParams, req.params)
  const body = parse(moderateDoubtBody, req.body)
  res.json(ok(await moderateDoubt(id, currentUser(req), body)))
})