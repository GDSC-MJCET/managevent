import { Router } from 'express'
import {
  changeStatusBody,
  createEventBody,
  idParams,
  listClubEventsQuery,
  listEventsQuery,
  updateEventBody,
} from './events.contracts.js'
import {
  changeStatus,
  createEvent,
  deleteEvent,
  getEvent,
  listClubEvents,
  listEvents,
  updateEvent,
} from './events.service.js'
import { requireAuth } from '../../middleware/auth.js'
import { currentUser, optionalAuth } from './auth.js'
import { ok, parse } from './http.js'

/** Mounted at /api in app.ts. Express 5 forwards async errors to errorHandler. */
export const eventsRouter = Router()

eventsRouter.post('/events', requireAuth, async (req, res) => {
  const body = parse(createEventBody, req.body)
  res.status(201).json(ok(await createEvent(currentUser(req), body)))
})

eventsRouter.get('/events', optionalAuth, async (req, res) => {
  const query = parse(listEventsQuery, req.query)
  res.json(ok(await listEvents(query)))
})

eventsRouter.get('/events/:id', optionalAuth, async (req, res) => {
  const { id } = parse(idParams, req.params)
  res.json(ok(await getEvent(id, req.user ?? null)))
})

eventsRouter.patch('/events/:id', requireAuth, async (req, res) => {
  const { id } = parse(idParams, req.params)
  const body = parse(updateEventBody, req.body)
  res.json(ok(await updateEvent(id, currentUser(req), body)))
})

eventsRouter.delete('/events/:id', requireAuth, async (req, res) => {
  const { id } = parse(idParams, req.params)
  res.json(ok(await deleteEvent(id, currentUser(req))))
})

eventsRouter.patch('/events/:id/status', requireAuth, async (req, res) => {
  const { id } = parse(idParams, req.params)
  const { status } = parse(changeStatusBody, req.body)
  res.json(ok(await changeStatus(id, currentUser(req), status)))
})

eventsRouter.get('/clubs/:id/events', optionalAuth, async (req, res) => {
  const { id } = parse(idParams, req.params)
  const query = parse(listClubEventsQuery, req.query)
  res.json(ok(await listClubEvents(id, req.user ?? null, query)))
})