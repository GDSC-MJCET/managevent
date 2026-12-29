import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createTestJwt } from '../helpers/auth.js'

const mockPrisma = {
  event: {
    findUnique: vi.fn(),
  },
  techLink: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  recapSettings: {
    upsert: vi.fn(),
  },
}

vi.mock('../../src/db/index.js', () => ({
  prisma: mockPrisma,
}))

const { app } = await import('../../src/app.js')

describe('Recap module (AD-03 and AD-04)', () => {
  const OWNER_ID = '11111111-1111-4111-8111-111111111111'
  const NON_OWNER_ID = '22222222-2222-4222-8222-222222222222'
  const STUDENT_ID = '33333333-3333-4333-8333-333333333333'
  const EVENT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  const CLUB_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
  const GALLERY_ID_1 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'
  const LINK_ID_1 = '88888888-8888-4888-8888-888888888881'
  const SPEAKER_ID_1 = '99999999-9999-4999-8999-999999999991'

  const ownerAuth = `Bearer ${createTestJwt(OWNER_ID, 'club_admin')}`
  const nonOwnerAuth = `Bearer ${createTestJwt(NON_OWNER_ID, 'club_admin')}`
  const studentAuth = `Bearer ${createTestJwt(STUDENT_ID, 'student')}`
  const expiredAuth = `Bearer ${createTestJwt(OWNER_ID, 'club_admin', {
    exp: Math.floor(Date.now() / 1000) - 60,
  })}`

  const endedEvent = {
    id: EVENT_ID,
    title: 'Build With AI Workshop 2026',
    description: 'Hands-on workshop at MJCET.',
    bannerUrl: 'https://res.cloudinary.com/demo/banner.jpg',
    venue: 'Ghulam Ahmed Auditorium',
    startsAt: new Date('2026-11-16T09:30:00Z'),
    endsAt: new Date('2026-11-16T16:30:00Z'),
    status: 'ended' as const,
    club: {
      id: CLUB_ID,
      name: 'GDSC MJCET',
      logoUrl: 'https://res.cloudinary.com/demo/logo.png',
      ownerId: OWNER_ID,
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Shared Auth (real AL-04 JWT verification) ─────────────────────────────
  describe('Auth & JWT integration (AL-04)', () => {
    it('rejects missing token with 401 UNAUTHENTICATED', async () => {
      const res = await request(app)
        .post(`/api/events/${EVENT_ID}/links`)
        .send({ title: 'Link' })
      expect(res.status).toBe(401)
      expect(res.body.error.code).toBe('UNAUTHENTICATED')
    })

    it('rejects expired JWT with 401 UNAUTHENTICATED', async () => {
      const res = await request(app)
        .post(`/api/events/${EVENT_ID}/links`)
        .set('Authorization', expiredAuth)
        .send({ title: 'Link' })
      expect(res.status).toBe(401)
      expect(res.body.error.code).toBe('UNAUTHENTICATED')
    })

    it('ignores spoofed x-user-id headers (no test shim)', async () => {
      const res = await request(app)
        .post(`/api/events/${EVENT_ID}/links`)
        .set('x-user-id', OWNER_ID)
        .set('x-user-role', 'club_admin')
        .send({ title: 'Link' })
      expect(res.status).toBe(401)
      expect(res.body.error.code).toBe('UNAUTHENTICATED')
    })

    it('rejects student role on club-only endpoints with 403 FORBIDDEN', async () => {
      const res = await request(app)
        .post(`/api/events/${EVENT_ID}/links`)
        .set('Authorization', studentAuth)
        .send({ title: 'Should fail' })
      expect(res.status).toBe(403)
      expect(res.body.error.code).toBe('FORBIDDEN')
    })
  })

  // ── AD-03: Technical Links ────────────────────────────────────────────────
  describe('AD-03: Technical Links API', () => {
    it('POST creates a link with trimmed values and defaults position to 0', async () => {
      mockPrisma.event.findUnique.mockResolvedValue(endedEvent)
      mockPrisma.techLink.create.mockResolvedValueOnce({
        id: LINK_ID_1,
        eventId: EVENT_ID,
        title: 'Starter Repo',
        description: null,
        githubUrl: 'https://github.com/GDSC-MJCET/starter',
        url: 'https://example.com/slides',
        position: 0,
      })

      const res = await request(app)
        .post(`/api/events/${EVENT_ID}/links`)
        .set('Authorization', ownerAuth)
        .send({
          title: '  Starter Repo  ',
          github_url: '  https://github.com/GDSC-MJCET/starter  ',
          url: '  https://example.com/slides  ',
        })

      expect(res.status).toBe(201)
      expect(res.body.ok).toBe(true)
      expect(res.body.data.link).toEqual({
        id: LINK_ID_1,
        event_id: EVENT_ID,
        title: 'Starter Repo',
        description: null,
        github_url: 'https://github.com/GDSC-MJCET/starter',
        url: 'https://example.com/slides',
        position: 0,
      })
    })

    it('POST rejects non-ended event with RECAP_LOCKED and non-owner with FORBIDDEN', async () => {
      mockPrisma.event.findUnique.mockResolvedValue({ ...endedEvent, status: 'live' })
      const lockedRes = await request(app)
        .post(`/api/events/${EVENT_ID}/links`)
        .set('Authorization', ownerAuth)
        .send({ title: 'Locked Link' })
      expect(lockedRes.status).toBe(409)
      expect(lockedRes.body.error.code).toBe('RECAP_LOCKED')

      mockPrisma.event.findUnique.mockResolvedValue({ ...endedEvent, status: 'draft' })
      const forbidRes = await request(app)
        .post(`/api/events/${EVENT_ID}/links`)
        .set('Authorization', nonOwnerAuth)
        .send({ title: 'Foreign Link' })
      expect(forbidRes.status).toBe(403)
      expect(forbidRes.body.error.code).toBe('FORBIDDEN')
    })

    it.each([
      ['javascript:alert(1)', 'https://example.com'],
      ['https://gitlab.com/org/repo', 'https://example.com'],
      ['https://github.com.evil.com/org/repo', 'https://example.com'],
      ['https://github.com/org/repo', 'ftp://example.com/file'],
      ['https://github.com/org/repo', 'javascript:alert(1)'],
    ])('POST rejects invalid github_url=%s or url=%s with VALIDATION', async (gh, url) => {
      mockPrisma.event.findUnique.mockResolvedValue(endedEvent)
      const res = await request(app)
        .post(`/api/events/${EVENT_ID}/links`)
        .set('Authorization', ownerAuth)
        .send({ title: 'Bad Link', github_url: gh, url })
      expect(res.status).toBe(400)
      expect(res.body.error.code).toBe('VALIDATION')
    })

    it('PATCH updates partial fields / clears nullable fields and enforces BR-P1 & ownership', async () => {
      mockPrisma.techLink.findUnique.mockResolvedValueOnce({
        id: LINK_ID_1,
        eventId: EVENT_ID,
        event: endedEvent,
      })
      mockPrisma.techLink.update.mockResolvedValueOnce({
        id: LINK_ID_1,
        eventId: EVENT_ID,
        title: 'Renamed',
        description: null,
        githubUrl: null,
        url: 'https://example.com/slides',
        position: 2,
      })

      const okRes = await request(app)
        .patch(`/api/links/${LINK_ID_1}`)
        .set('Authorization', ownerAuth)
        .send({ title: 'Renamed', description: null, github_url: null, position: 2 })
      expect(okRes.status).toBe(200)
      expect(okRes.body.data.link.position).toBe(2)

      const emptyRes = await request(app)
        .patch(`/api/links/${LINK_ID_1}`)
        .set('Authorization', ownerAuth)
        .send({})
      expect(emptyRes.status).toBe(400)
      expect(emptyRes.body.error.code).toBe('VALIDATION')

      mockPrisma.techLink.findUnique.mockResolvedValueOnce({
        id: LINK_ID_1,
        eventId: EVENT_ID,
        event: endedEvent,
      })
      const forbidRes = await request(app)
        .patch(`/api/links/${LINK_ID_1}`)
        .set('Authorization', nonOwnerAuth)
        .send({ title: 'Hijack' })
      expect(forbidRes.status).toBe(403)
      expect(forbidRes.body.error.code).toBe('FORBIDDEN')

      mockPrisma.techLink.findUnique.mockResolvedValueOnce({
        id: LINK_ID_1,
        eventId: EVENT_ID,
        event: { ...endedEvent, status: 'live' },
      })
      const lockedRes = await request(app)
        .patch(`/api/links/${LINK_ID_1}`)
        .set('Authorization', ownerAuth)
        .send({ title: 'Locked' })
      expect(lockedRes.status).toBe(409)
      expect(lockedRes.body.error.code).toBe('RECAP_LOCKED')
    })

    it('DELETE removes a link and enforces ownership, BR-P1, and NOT_FOUND', async () => {
      mockPrisma.techLink.findUnique.mockResolvedValueOnce({
        id: LINK_ID_1,
        eventId: EVENT_ID,
        event: endedEvent,
      })
      mockPrisma.techLink.delete.mockResolvedValueOnce({ id: LINK_ID_1 })

      const okRes = await request(app)
        .delete(`/api/links/${LINK_ID_1}`)
        .set('Authorization', ownerAuth)
      expect(okRes.status).toBe(200)
      expect(okRes.body.data).toEqual({ deleted: true, id: LINK_ID_1 })

      mockPrisma.techLink.findUnique.mockResolvedValueOnce({
        id: LINK_ID_1,
        eventId: EVENT_ID,
        event: endedEvent,
      })
      const forbidRes = await request(app)
        .delete(`/api/links/${LINK_ID_1}`)
        .set('Authorization', nonOwnerAuth)
      expect(forbidRes.status).toBe(403)
      expect(forbidRes.body.error.code).toBe('FORBIDDEN')

      mockPrisma.techLink.findUnique.mockResolvedValueOnce({
        id: LINK_ID_1,
        eventId: EVENT_ID,
        event: { ...endedEvent, status: 'open' },
      })
      const lockedRes = await request(app)
        .delete(`/api/links/${LINK_ID_1}`)
        .set('Authorization', ownerAuth)
      expect(lockedRes.status).toBe(409)
      expect(lockedRes.body.error.code).toBe('RECAP_LOCKED')

      mockPrisma.techLink.findUnique.mockResolvedValueOnce(null)
      const missRes = await request(app)
        .delete(`/api/links/${LINK_ID_1}`)
        .set('Authorization', ownerAuth)
      expect(missRes.status).toBe(404)
      expect(missRes.body.error.code).toBe('NOT_FOUND')
    })

    it('rejects invalid UUID params with VALIDATION', async () => {
      const badLink = await request(app)
        .delete('/api/links/not-a-uuid')
        .set('Authorization', ownerAuth)
      expect(badLink.status).toBe(400)
      expect(badLink.body.error.code).toBe('VALIDATION')
    })
  })

  // ── AD-04: Recap Aggregation & Publish ────────────────────────────────────
  describe('AD-04: Recap Aggregation & Publish API', () => {
    const fullEndedEvent = (published: boolean) => ({
      ...endedEvent,
      recapSettings: published
        ? { eventId: EVENT_ID, published: true, publishedAt: new Date('2026-11-17T10:00:00Z') }
        : { eventId: EVENT_ID, published: false, publishedAt: null },
      galleryItems: [
        {
          id: GALLERY_ID_1,
          eventId: EVENT_ID,
          fileUrl: 'https://res.cloudinary.com/demo/photo1.jpg',
          caption: 'Keynote',
          position: 0,
        },
      ],
      techLinks: [
        {
          id: LINK_ID_1,
          eventId: EVENT_ID,
          title: 'Starter Repo',
          description: 'Demo code',
          githubUrl: 'https://github.com/GDSC-MJCET/starter',
          url: 'https://example.com/slides',
          position: 0,
        },
      ],
      speakers: [
        {
          id: SPEAKER_ID_1,
          name: 'Riya Deshmukh',
          bio: 'ML Engineer',
          photoUrl: 'https://res.cloudinary.com/demo/riya.jpg',
          topic: 'LLM Evaluation',
          links: { github: 'https://github.com/riyadeshmukh' },
          position: 0,
        },
      ],
    })

    it('GET /api/events/:id/recap returns 404 when event does not exist', async () => {
      mockPrisma.event.findUnique.mockResolvedValueOnce(null)
      const res = await request(app).get(`/api/events/${EVENT_ID}/recap`)
      expect(res.status).toBe(404)
      expect(res.body.error.code).toBe('NOT_FOUND')
    })

    it('GET /api/events/:id/recap hides draft events from non-owners (BR-E4)', async () => {
      mockPrisma.event.findUnique.mockResolvedValueOnce({
        ...fullEndedEvent(false),
        status: 'draft',
      })
      const anonRes = await request(app).get(`/api/events/${EVENT_ID}/recap`)
      expect(anonRes.status).toBe(404)
      expect(anonRes.body.error.code).toBe('NOT_FOUND')

      mockPrisma.event.findUnique.mockResolvedValueOnce({
        ...fullEndedEvent(false),
        status: 'draft',
      })
      const ownerRes = await request(app)
        .get(`/api/events/${EVENT_ID}/recap`)
        .set('Authorization', ownerAuth)
      expect(ownerRes.status).toBe(409)
      expect(ownerRes.body.error.code).toBe('RECAP_LOCKED')
    })

    it('GET /api/events/:id/recap rejects non-ended open/live event with RECAP_LOCKED (BR-P1)', async () => {
      mockPrisma.event.findUnique.mockResolvedValueOnce({
        ...fullEndedEvent(true),
        status: 'open',
      })
      const res = await request(app)
        .get(`/api/events/${EVENT_ID}/recap`)
        .set('Authorization', ownerAuth)
      expect(res.status).toBe(409)
      expect(res.body.error.code).toBe('RECAP_LOCKED')
    })

    it('GET /api/events/:id/recap hides unpublished recap from public/students (BR-P2)', async () => {
      mockPrisma.event.findUnique.mockResolvedValueOnce(fullEndedEvent(false))
      const anonRes = await request(app).get(`/api/events/${EVENT_ID}/recap`)
      expect(anonRes.status).toBe(403)
      expect(anonRes.body.error.code).toBe('FORBIDDEN')

      mockPrisma.event.findUnique.mockResolvedValueOnce(fullEndedEvent(false))
      const studentRes = await request(app)
        .get(`/api/events/${EVENT_ID}/recap`)
        .set('Authorization', studentAuth)
      expect(studentRes.status).toBe(403)
      expect(studentRes.body.error.code).toBe('FORBIDDEN')
    })

    it('GET /api/events/:id/recap allows club owner to preview unpublished recap', async () => {
      mockPrisma.event.findUnique.mockResolvedValueOnce(fullEndedEvent(false))
      const res = await request(app)
        .get(`/api/events/${EVENT_ID}/recap`)
        .set('Authorization', ownerAuth)

      expect(res.status).toBe(200)
      expect(res.body.ok).toBe(true)
      expect(res.body.data.recap.published).toBe(false)
      expect(res.body.data.gallery).toHaveLength(1)
      expect(res.body.data.links).toHaveLength(1)
      expect(res.body.data.speakers).toHaveLength(1)
      expect(res.body.data.leaderboard.source).toBe('mock')
      expect(res.body.data.leaderboard.items.length).toBeGreaterThan(0)
      expect(res.body.data.event.club.ownerId).toBeUndefined()
    })

    it('GET /api/events/:id/recap returns published recap publicly with mock leaderboard and speakers', async () => {
      mockPrisma.event.findUnique.mockResolvedValueOnce(fullEndedEvent(true))
      const res = await request(app).get(`/api/events/${EVENT_ID}/recap`)

      expect(res.status).toBe(200)
      expect(res.body.data.recap.published).toBe(true)
      expect(res.body.data.recap.published_at).toBe('2026-11-17T10:00:00.000Z')
      expect(res.body.data.speakers[0].name).toBe('Riya Deshmukh')
      expect(res.body.data.leaderboard.source).toBe('mock')
      const ranks = res.body.data.leaderboard.items.map((i: { rank: number }) => i.rank)
      expect(ranks.filter((r: number) => r === 2).length).toBeGreaterThanOrEqual(2)
    })

    it('PATCH /api/events/:id/recap/publish publishes and unpublishes ended event recap', async () => {
      mockPrisma.event.findUnique.mockResolvedValue(endedEvent)
      mockPrisma.recapSettings.upsert
        .mockResolvedValueOnce({
          eventId: EVENT_ID,
          published: true,
          publishedAt: new Date('2026-11-17T10:00:00Z'),
        })
        .mockResolvedValueOnce({
          eventId: EVENT_ID,
          published: false,
          publishedAt: null,
        })

      const pubRes = await request(app)
        .patch(`/api/events/${EVENT_ID}/recap/publish`)
        .set('Authorization', ownerAuth)
        .send({ published: true })
      expect(pubRes.status).toBe(200)
      expect(pubRes.body.data).toEqual({
        event_id: EVENT_ID,
        published: true,
        published_at: '2026-11-17T10:00:00.000Z',
      })

      const unpubRes = await request(app)
        .patch(`/api/events/${EVENT_ID}/recap/publish`)
        .set('Authorization', ownerAuth)
        .send({ published: false })
      expect(unpubRes.status).toBe(200)
      expect(unpubRes.body.data).toEqual({
        event_id: EVENT_ID,
        published: false,
        published_at: null,
      })
    })

    it('PATCH /api/events/:id/recap/publish enforces BR-P1, ownership, and body validation', async () => {
      mockPrisma.event.findUnique.mockResolvedValue({ ...endedEvent, status: 'live' })
      const lockedRes = await request(app)
        .patch(`/api/events/${EVENT_ID}/recap/publish`)
        .set('Authorization', ownerAuth)
        .send({ published: true })
      expect(lockedRes.status).toBe(409)
      expect(lockedRes.body.error.code).toBe('RECAP_LOCKED')

      mockPrisma.event.findUnique.mockResolvedValue(endedEvent)
      const forbidRes = await request(app)
        .patch(`/api/events/${EVENT_ID}/recap/publish`)
        .set('Authorization', nonOwnerAuth)
        .send({ published: true })
      expect(forbidRes.status).toBe(403)
      expect(forbidRes.body.error.code).toBe('FORBIDDEN')

      const badBody = await request(app)
        .patch(`/api/events/${EVENT_ID}/recap/publish`)
        .set('Authorization', ownerAuth)
        .send({ published: 'yes' })
      expect(badBody.status).toBe(400)
      expect(badBody.body.error.code).toBe('VALIDATION')
    })
  })
})
