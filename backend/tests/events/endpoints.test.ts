import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { Prisma } from '@prisma/client'
import { app } from '../../src/app.js'
import { prisma } from '../../src/db/index.js'
import { createTestJwt } from '../helpers/auth.js'

vi.mock('../../src/db/index.js', () => {
  const db = {
    $queryRaw: vi.fn(),
    $transaction: vi.fn(),
    club: { findUnique: vi.fn() },
    event: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    rsvp: { count: vi.fn(), groupBy: vi.fn(), findUnique: vi.fn() },
    doubt: { findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), findMany: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn() },
    doubtVote: { create: vi.fn(), findMany: vi.fn() },
  }
  return { prisma: db, connectDatabase: vi.fn(), disconnectDatabase: vi.fn() }
})

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const EVENT = id(1)
const CLUB = id(2)
const DOUBT = id(3)
const OWNER = id(10)
const STUDENT = id(11)

const owner = { Authorization: `Bearer ${createTestJwt(OWNER, 'club_admin')}` }
const student = { Authorization: `Bearer ${createTestJwt(STUDENT, 'student')}` }

const club = { id: CLUB, name: 'GDSC MJCET', logoUrl: null, ownerId: OWNER, status: 'approved' }

function eventRow(status = 'open', settings: Record<string, unknown> = {}) {
  return {
    id: EVENT,
    clubId: CLUB,
    title: 'Intro to Docker',
    description: 'Hands-on workshop',
    bannerUrl: null,
    venue: 'Seminar Hall',
    startsAt: new Date('2027-01-15T10:00:00Z'),
    endsAt: new Date('2027-01-15T12:00:00Z'),
    status,
    createdAt: new Date('2026-12-29T09:00:00Z'),
    club,
    settings: { capacity: 80, approvalMode: 'auto_until_full', isPaid: false, price: null, qrUrl: null, ...settings },
  }
}

const doubtRow = {
  id: DOUBT,
  eventId: EVENT,
  userId: STUDENT,
  text: 'What is Docker?',
  status: 'open',
  answer: null,
  pinned: false,
  createdAt: new Date('2027-01-15T10:30:00Z'),
  user: { id: STUDENT, name: 'Asha' },
  _count: { votes: 0 },
}

const db = vi.mocked(prisma, true)
const found = (row: unknown) => db.event.findUnique.mockResolvedValue(row as never)

const newEvent = {
  title: 'Intro to Docker',
  description: 'Hands-on workshop',
  venue: 'Seminar Hall',
  starts_at: '2027-01-15T10:00:00Z',
  ends_at: '2027-01-15T12:00:00Z',
  capacity: 80,
}

beforeEach(() => {
  vi.resetAllMocks()
  db.$transaction.mockImplementation((async (arg: unknown) =>
    typeof arg === 'function' ? arg(prisma) : Promise.all(arg as Promise<unknown>[])) as never)
  db.rsvp.count.mockResolvedValue(0)
  db.rsvp.groupBy.mockResolvedValue([] as never)
  db.doubtVote.findMany.mockResolvedValue([])
})

describe('POST /api/events', () => {
  it('needs a token', async () => {
    const res = await request(app).post('/api/events').send(newEvent)
    expect(res.status).toBe(401)
  })

  it('rejects the old x-dev-user-id header', async () => {
    const res = await request(app).post('/api/events').set('x-dev-user-id', OWNER).send(newEvent)
    expect(res.status).toBe(401)
  })

  it('creates a draft for an approved club', async () => {
    db.club.findUnique.mockResolvedValue(club as never)
    db.event.create.mockResolvedValue(eventRow('draft') as never)
    const res = await request(app).post('/api/events').set(owner).send(newEvent)
    expect(res.status).toBe(201)
    expect(res.body.data.status).toBe('draft')
  })

  it('BR-C1: an unapproved club cannot host', async () => {
    db.club.findUnique.mockResolvedValue({ ...club, status: 'pending' } as never)
    const res = await request(app).post('/api/events').set(owner).send(newEvent)
    expect(res.status).toBe(403)
    expect(db.event.create).not.toHaveBeenCalled()
  })

  it('returns VALIDATION for a bad body', async () => {
    const res = await request(app).post('/api/events').set(owner).send({ ...newEvent, capacity: 0 })
    expect(res.body.error.code).toBe('VALIDATION')
  })
})

describe('GET events', () => {
  it('BR-E4: the public feed asks only for public statuses', async () => {
    db.event.findMany.mockResolvedValue([eventRow()] as never)
    db.event.count.mockResolvedValue(1)
    const res = await request(app).get('/api/events')
    expect(res.status).toBe(200)
    expect(res.body.data.total).toBe(1)
    expect(JSON.stringify(db.event.findMany.mock.calls[0]?.[0]?.where)).not.toContain('draft')
  })

  it('BR-E5: computes seats left', async () => {
    found(eventRow())
    db.rsvp.count.mockResolvedValue(30)
    const res = await request(app).get(`/api/events/${EVENT}`)
    expect(res.body.data.seats_left).toBe(50)
    expect(res.body.data.is_owner).toBe(false)
  })

  it('BR-E4: a draft is visible to its owner only', async () => {
    found(eventRow('draft'))
    expect((await request(app).get(`/api/events/${EVENT}`).set(student)).status).toBe(404)
    expect((await request(app).get(`/api/events/${EVENT}`).set(owner)).status).toBe(200)
  })

  it('GET /api/clubs/:id/events hides drafts from students', async () => {
    db.club.findUnique.mockResolvedValue(club as never)
    const res = await request(app).get(`/api/clubs/${CLUB}/events?status=draft`).set(student)
    expect(res.status).toBe(403)
  })
})

describe('PATCH and DELETE /api/events/:id', () => {
  it('BR-E1: only the owner edits', async () => {
    found(eventRow())
    const res = await request(app).patch(`/api/events/${EVENT}`).set(student).send({ title: 'Changed' })
    expect(res.status).toBe(403)
    expect(db.event.update).not.toHaveBeenCalled()
  })

  it('updates for the owner', async () => {
    found(eventRow())
    db.event.update.mockResolvedValue(eventRow('open', { capacity: 100 }) as never)
    const res = await request(app).patch(`/api/events/${EVENT}`).set(owner).send({ capacity: 100 })
    expect(res.body.data.capacity).toBe(100)
  })

  it('BR-E3: capacity cannot drop below approved', async () => {
    found(eventRow())
    db.rsvp.count.mockResolvedValue(10)
    const res = await request(app).patch(`/api/events/${EVENT}`).set(owner).send({ capacity: 5 })
    expect(res.body.error.code).toBe('CAPACITY_BELOW_APPROVED')
  })

  it('deletes a draft', async () => {
    found(eventRow('draft'))
    const res = await request(app).delete(`/api/events/${EVENT}`).set(owner)
    expect(res.body.data).toEqual({ id: EVENT })
  })

  it('BR-E1: cannot delete an open event', async () => {
    found(eventRow('open'))
    const res = await request(app).delete(`/api/events/${EVENT}`).set(owner)
    expect(res.status).toBe(409)
    expect(db.event.delete).not.toHaveBeenCalled()
  })
})

describe('PATCH /api/events/:id/status', () => {
  const move = (status: string) => request(app).patch(`/api/events/${EVENT}/status`).set(owner).send({ status })

  it('moves draft to open', async () => {
    found(eventRow('draft'))
    db.event.update.mockResolvedValue(eventRow('open') as never)
    expect((await move('open')).body.data.status).toBe('open')
  })

  it('BR-E1: no backward moves', async () => {
    found(eventRow('live'))
    expect((await move('open')).body.error.code).toBe('CONFLICT')
  })

  it('BR-E2: a paid event needs a QR', async () => {
    found(eventRow('draft', { isPaid: true }))
    expect((await move('open')).body.error.code).toBe('QR_REQUIRED')
  })
})

describe('doubts endpoints', () => {
  beforeEach(() => {
    found(eventRow('live'))
    db.rsvp.findUnique.mockResolvedValue({ status: 'approved' } as never)
  })

  const ask = () => request(app).post(`/api/events/${EVENT}/doubts`).set(student).send({ text: 'What is Docker?' })
  const vote = () => request(app).post(`/api/doubts/${DOUBT}/vote`).set(student)

  it('an approved attendee can ask', async () => {
    db.doubt.create.mockResolvedValue(doubtRow as never)
    const res = await ask()
    expect(res.status).toBe(201)
    expect(res.body.data.is_mine).toBe(true)
  })

  it('BR-L1: an unapproved user is refused', async () => {
    db.rsvp.findUnique.mockResolvedValue({ status: 'pending' } as never)
    expect((await ask()).body.error.code).toBe('NOT_APPROVED')
  })

  it('lists doubts and hides author names from students', async () => {
    db.doubt.findMany.mockResolvedValue([doubtRow] as never)
    db.doubt.count.mockResolvedValue(1)
    const res = await request(app).get(`/api/events/${EVENT}/doubts`).set(student)
    expect(res.body.data.items[0].author_name).toBeNull()
  })

  it('records a vote', async () => {
    db.doubt.findUnique.mockResolvedValue({ id: DOUBT, eventId: EVENT } as never)
    db.doubt.findUniqueOrThrow.mockResolvedValue({ ...doubtRow, _count: { votes: 1 } } as never)
    expect((await vote()).body.data.votes).toBe(1)
  })

  it('BR-L6: a second vote returns CONFLICT', async () => {
    db.doubt.findUnique.mockResolvedValue({ id: DOUBT, eventId: EVENT } as never)
    db.doubtVote.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('duplicate', { code: 'P2002', clientVersion: 'test' }),
    )
    expect((await vote()).body.error.code).toBe('CONFLICT')
  })

  it('BR-L7: only the owner answers', async () => {
    db.doubt.findUnique.mockResolvedValue({ id: DOUBT, eventId: EVENT, event: { club } } as never)
    db.doubt.update.mockResolvedValue({ ...doubtRow, status: 'answered', answer: 'A container tool' } as never)
    const send = (who: typeof owner) =>
      request(app).patch(`/api/doubts/${DOUBT}`).set(who).send({ answer: 'A container tool' })
    expect((await send(student)).status).toBe(403)
    expect((await send(owner)).body.data.status).toBe('answered')
  })
})
