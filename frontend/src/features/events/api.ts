import { mockEvents } from './mock-data'
import { authHeaders, currentClubId } from './session'
import type {
  ClubSummary,
  Doubt,
  EventCardData,
  EventDetailData,
  EventInput,
  EventStatus,
  ListEventsParams,
  Page,
  Speaker,
} from './types'

/**
 * Mock mode is ON unless you set VITE_USE_MOCK=false in frontend/.env.
 * To use the real backend: VITE_USE_MOCK=false (and VITE_API_URL if it is not http://localhost:4000).
 */
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000'

export class ApiClientError extends Error {
  code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'ApiClientError'
    this.code = code
  }
}

interface Envelope<T> {
  ok: boolean
  data: T | null
  error: { code: string; message: string } | null
}

async function request<T>(path: string, method = 'GET', payload?: unknown): Promise<T> {
  const headers = authHeaders()
  const isFile = payload instanceof FormData
  if (payload !== undefined && !isFile) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: isFile ? payload : payload === undefined ? undefined : JSON.stringify(payload),
    })
  } catch {
    throw new ApiClientError('NETWORK', 'Cannot reach the server. Is the backend running?')
  }

  const body = (await response.json()) as Envelope<T>
  if (!body.ok || body.data === null) {
    throw new ApiClientError(
      body.error?.code ?? 'INTERNAL',
      body.error?.message ?? 'Something went wrong',
    )
  }
  return body.data
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function toCard(detail: EventDetailData): EventCardData {
  return {
    id: detail.id,
    club: detail.club,
    title: detail.title,
    banner_url: detail.banner_url,
    venue: detail.venue,
    starts_at: detail.starts_at,
    ends_at: detail.ends_at,
    status: detail.status,
    is_paid: detail.is_paid,
    price: detail.price,
    capacity: detail.capacity,
    seats_left: detail.seats_left,
  }
}

async function mockListEvents(params: ListEventsParams): Promise<Page<EventCardData>> {
  await wait(300)
  const page = params.page ?? 1
  const limit = params.limit ?? 20
  const q = params.q?.trim().toLowerCase()

  // Same rules as the backend: no drafts in the public feed (BR-E4).
  const matches = mockEvents
    .filter((e) => e.status !== 'draft')
    .filter((e) => !params.club || e.club.id === params.club)
    .filter((e) => params.paid === undefined || e.is_paid === params.paid)
    .filter((e) => !q || e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q))
    .filter((e) => !params.from || e.starts_at >= params.from)
    .filter((e) => !params.to || e.starts_at <= params.to)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))

  return {
    items: matches.slice((page - 1) * limit, page * limit).map(toCard),
    page,
    limit,
    total: matches.length,
  }
}

function findMock(id: string): EventDetailData {
  const found = mockEvents.find((e) => e.id === id)
  const isOwner = found?.club.id === currentClubId()
  if (!found || (found.status === 'draft' && !isOwner)) {
    throw new ApiClientError('NOT_FOUND', 'Event not found')
  }
  found.is_owner = isOwner
  return found
}

async function mockGetEvent(id: string): Promise<EventDetailData> {
  await wait(250)
  return { ...findMock(id) }
}

export function listEvents(params: ListEventsParams): Promise<Page<EventCardData>> {
  if (USE_MOCK) return mockListEvents(params)

  const query = new URLSearchParams()
  if (params.q) query.set('q', params.q)
  if (params.club) query.set('club', params.club)
  if (params.from) query.set('from', params.from)
  if (params.to) query.set('to', params.to)
  if (params.paid !== undefined) query.set('paid', String(params.paid))
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  const qs = query.toString()
  return request<Page<EventCardData>>(`/events${qs ? `?${qs}` : ''}`)
}

export function getEvent(id: string): Promise<EventDetailData> {
  if (USE_MOCK) return mockGetEvent(id)
  return request<EventDetailData>(`/events/${encodeURIComponent(id)}`)
}
export async function listClubEvents(clubId: string, status?: EventStatus): Promise<Page<EventCardData>> {
  if (USE_MOCK) {
    await wait(250)
    const items = mockEvents
      .filter((e) => e.club.id === clubId && (!status || e.status === status))
      .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
      .map(toCard)
    return { items, page: 1, limit: 50, total: items.length }
  }
  const filter = status ? `&status=${status}` : ''
  return request(`/clubs/${encodeURIComponent(clubId)}/events?limit=50${filter}`)
}

/** Clubs for the Discover filter, taken from the feed until Ayub's GET /api/clubs (AB-03) lands. */
export async function listFeedClubs(): Promise<ClubSummary[]> {
  const { items } = await listEvents({ limit: 50 })
  return [...new Map(items.map((e) => [e.club.id, e.club])).values()]
}

export async function createEvent(input: EventInput): Promise<EventDetailData> {
  if (!USE_MOCK) return request('/events', 'POST', input)
  await wait(300)
  const club = mockEvents.find((e) => e.club.id === currentClubId())?.club
  if (!club) throw new ApiClientError('FORBIDDEN', 'Register your club before hosting events')
  const created: EventDetailData = {
    ...input,
    id: crypto.randomUUID(),
    club,
    status: 'draft',
    seats_left: input.capacity,
    created_at: new Date().toISOString(),
    is_owner: true,
  }
  mockEvents.push(created)
  return created
}

export async function updateEvent(id: string, input: EventInput): Promise<EventDetailData> {
  if (!USE_MOCK) return request(`/events/${encodeURIComponent(id)}`, 'PATCH', input)
  await wait(300)
  const found = findMock(id)
  const taken = found.capacity - found.seats_left
  if (input.capacity < taken) {
    throw new ApiClientError('CAPACITY_BELOW_APPROVED', `Capacity cannot be lower than the ${taken} approved attendees`)
  }
  if (found.status !== 'draft' && input.is_paid && !input.qr_url) {
    throw new ApiClientError('QR_REQUIRED', 'Add a payment QR code before opening a paid event')
  }
  Object.assign(found, input, { seats_left: input.capacity - taken })
  return { ...found }
}

export async function changeStatus(id: string, status: EventStatus): Promise<EventDetailData> {
  if (!USE_MOCK) return request(`/events/${encodeURIComponent(id)}/status`, 'PATCH', { status })
  await wait(250)
  const found = findMock(id)
  if (status === 'open' && found.is_paid && !found.qr_url) {
    throw new ApiClientError('QR_REQUIRED', 'Add a payment QR code before opening a paid event')
  }
  found.status = status
  return { ...found }
}

export async function deleteEvent(id: string): Promise<{ id: string }> {
  if (!USE_MOCK) return request(`/events/${encodeURIComponent(id)}`, 'DELETE')
  await wait(250)
  mockEvents.splice(mockEvents.indexOf(findMock(id)), 1)
  return { id }
}

/** Ayub's upload service (AB-01/AB-05). The form field name "file" needs confirming with him. */
export async function uploadFile(file: File): Promise<string> {
  if (USE_MOCK) return URL.createObjectURL(file)
  const form = new FormData()
  form.append('file', file)
  const { url } = await request<{ id: string; url: string }>('/uploads', 'POST', form)
  return url
}

/**
 * Ayub's GET /api/events/:id/speakers (AB-06) is not built yet, so this assumes
 * data is an array of speakers. Confirm the shape with him.
 */
export async function listSpeakers(eventId: string): Promise<Speaker[]> {
  if (!USE_MOCK) return request(`/events/${encodeURIComponent(eventId)}/speakers`)
  await wait(200)
  return [
    { id: 'speaker-1', name: 'Demo Speaker', bio: null, photo_url: null, topic: 'Sample topic', position: 0 },
  ]
}

const mockDoubts: Doubt[] = []
const byRank = (a: Doubt, b: Doubt) =>
  Number(b.pinned) - Number(a.pinned) || b.votes - a.votes || b.created_at.localeCompare(a.created_at)

function findDoubt(id: string): Doubt {
  const found = mockDoubts.find((d) => d.id === id)
  if (!found) throw new ApiClientError('NOT_FOUND', 'Doubt not found')
  return found
}

export async function listDoubts(eventId: string): Promise<Page<Doubt>> {
  if (!USE_MOCK) return request(`/events/${encodeURIComponent(eventId)}/doubts?limit=100`)
  const items = mockDoubts.filter((d) => d.event_id === eventId).sort(byRank).map((d) => ({ ...d }))
  return { items, page: 1, limit: 100, total: items.length }
}

export async function askDoubt(eventId: string, text: string): Promise<Doubt> {
  if (!USE_MOCK) return request(`/events/${encodeURIComponent(eventId)}/doubts`, 'POST', { text })
  const doubt: Doubt = {
    id: crypto.randomUUID(),
    event_id: eventId,
    text,
    status: 'open',
    answer: null,
    pinned: false,
    votes: 0,
    created_at: new Date().toISOString(),
    has_voted: false,
    is_mine: true,
    author_name: 'Demo student',
  }
  mockDoubts.push(doubt)
  return doubt
}

export async function voteDoubt(id: string): Promise<Doubt> {
  if (!USE_MOCK) return request(`/doubts/${encodeURIComponent(id)}/vote`, 'POST')
  const doubt = findDoubt(id)
  if (doubt.has_voted) throw new ApiClientError('CONFLICT', 'You have already voted for this doubt')
  doubt.has_voted = true
  doubt.votes += 1
  return doubt
}

export async function moderateDoubt(id: string, change: { answer?: string; pinned?: boolean }): Promise<Doubt> {
  if (!USE_MOCK) return request(`/doubts/${encodeURIComponent(id)}`, 'PATCH', change)
  const doubt = findDoubt(id)
  Object.assign(doubt, change)
  if (change.answer) doubt.status = 'answered'
  return doubt
}
