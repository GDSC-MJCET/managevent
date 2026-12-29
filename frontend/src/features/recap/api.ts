import {
  addMockCertificates,
  createMockUploadedUrl,
  DEMO_ATTENDEES,
  getMockCertificatesState,
  getMockRecapState,
  updateMockRecap,
} from './mock-data'
import { getAuthToken, getViewerRole, isRecapMockMode } from './session'
import type {
  ApiEnvelope,
  ApiErrorEnvelope,
  CertificateItem,
  GalleryItem,
  RecapData,
  TechLink,
} from './types'

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000'

export class RecapApiError extends Error {
  readonly code: string
  readonly status: number

  constructor(code: string, message: string, status: number) {
    super(message)
    this.name = 'RecapApiError'
    this.code = code
    this.status = status
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken()
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  let payload: ApiEnvelope<T> | ApiErrorEnvelope | null
  try {
    payload = (await res.json()) as ApiEnvelope<T> | ApiErrorEnvelope
  } catch {
    payload = null
  }

  if (!res.ok || !payload || !payload.ok) {
    const err =
      payload && !payload.ok
        ? payload.error
        : { code: 'INTERNAL', message: `Request failed (${res.status})` }
    throw new RecapApiError(err.code, err.message, res.status)
  }

  return payload.data
}

/**
 * Calls Ayub's shared POST /api/uploads endpoint (README §3 rule 7).
 * Falls back to a local object URL only when running in mock preview mode
 * until AB-05 lands on dev/main.
 */
export async function uploadAsset(
  file: File,
  kind: 'image' | 'pdf',
  access: 'public' | 'private' = 'public',
): Promise<{ id: string; url: string; mocked: boolean }> {
  if (isRecapMockMode()) {
    return {
      id: `mock-upload-${crypto.randomUUID()}`,
      url: createMockUploadedUrl(file),
      mocked: true,
    }
  }

  const form = new FormData()
  form.append('file', file)
  form.append('kind', kind)
  form.append('access', access)

  const data = await apiFetch<{ id: string; url: string }>('/api/uploads', {
    method: 'POST',
    body: form,
  })
  return { ...data, mocked: false }
}

// ── Safe URL Helpers (mirrors backend validation rules) ─────────────────────

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:'])
const GITHUB_HOSTS = new Set(['github.com', 'www.github.com', 'gist.github.com'])

export function isSafeHttpUrl(value: string): boolean {
  if (
    isRecapMockMode() &&
    (value.startsWith('data:image/svg+xml;') || value.startsWith('blob:'))
  ) {
    return true
  }
  try {
    return ALLOWED_PROTOCOLS.has(new URL(value).protocol)
  } catch {
    return false
  }
}

export function isStrictHttpUrl(value: string): boolean {
  try {
    return ALLOWED_PROTOCOLS.has(new URL(value).protocol)
  } catch {
    return false
  }
}

export function isValidGitHubUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return (
      ALLOWED_PROTOCOLS.has(parsed.protocol) &&
      GITHUB_HOSTS.has(parsed.hostname.toLowerCase())
    )
  } catch {
    return false
  }
}

// ── AD-04: Recap Aggregation & Publish ──────────────────────────────────────

export async function fetchEventRecap(eventId: string): Promise<RecapData> {
  if (isRecapMockMode()) {
    const data = getMockRecapState()
    if (data.event.status !== 'ended') {
      throw new RecapApiError(
        'RECAP_LOCKED',
        'Recap is locked until the event has ended',
        409,
      )
    }
    const isOwner = getViewerRole() !== 'student'
    if (!data.recap.published && !isOwner) {
      throw new RecapApiError(
        'FORBIDDEN',
        'This recap has not been published yet',
        403,
      )
    }
    return data
  }

  return apiFetch<RecapData>(`/api/events/${eventId}/recap`)
}

export async function publishEventRecap(
  eventId: string,
  published: boolean,
): Promise<{ event_id: string; published: boolean; published_at: string | null }> {
  if (isRecapMockMode()) {
    const current = getMockRecapState()
    if (current.event.status !== 'ended') {
      throw new RecapApiError(
        'RECAP_LOCKED',
        'Recap is locked until the event has ended',
        409,
      )
    }
    const updated = updateMockRecap((draft) => {
      draft.recap.published = published
      draft.recap.published_at = published ? new Date().toISOString() : null
    })
    return {
      event_id: eventId,
      published: updated.recap.published,
      published_at: updated.recap.published_at,
    }
  }

  return apiFetch(`/api/events/${eventId}/recap/publish`, {
    method: 'PATCH',
    body: JSON.stringify({ published }),
  })
}

// ── AD-01: Gallery ──────────────────────────────────────────────────────────

export async function bulkAddGallery(
  eventId: string,
  items: { file_url: string; caption?: string | null; position: number }[],
): Promise<{ items: GalleryItem[] }> {
  if (isRecapMockMode()) {
    const created: GalleryItem[] = items.map((item) => ({
      id: crypto.randomUUID(),
      event_id: eventId,
      file_url: item.file_url,
      caption: item.caption ?? null,
      position: item.position,
    }))
    updateMockRecap((draft) => {
      draft.gallery.push(...created)
      draft.gallery.sort((a, b) => a.position - b.position)
    })
    return { items: created }
  }

  return apiFetch(`/api/events/${eventId}/gallery`, {
    method: 'POST',
    body: JSON.stringify({ items }),
  })
}

export async function patchGallery(
  eventId: string,
  items: { id: string; caption?: string | null; position?: number }[],
): Promise<{ updated: number; items: GalleryItem[] }> {
  if (isRecapMockMode()) {
    const next = updateMockRecap((draft) => {
      for (const patch of items) {
        const target = draft.gallery.find((g) => g.id === patch.id)
        if (!target) continue
        if (patch.caption !== undefined) target.caption = patch.caption
        if (patch.position !== undefined) target.position = patch.position
      }
      draft.gallery.sort((a, b) => a.position - b.position)
    })
    return { updated: items.length, items: next.gallery }
  }

  return apiFetch(`/api/events/${eventId}/gallery`, {
    method: 'PATCH',
    body: JSON.stringify({ items }),
  })
}

export async function deleteGalleryItem(
  galleryItemId: string,
): Promise<{ deleted: true; id: string }> {
  if (isRecapMockMode()) {
    updateMockRecap((draft) => {
      draft.gallery = draft.gallery
        .filter((g) => g.id !== galleryItemId)
        .map((g, idx) => ({ ...g, position: idx }))
    })
    return { deleted: true, id: galleryItemId }
  }

  return apiFetch(`/api/gallery/${galleryItemId}`, { method: 'DELETE' })
}

// ── AD-03: Technical Links ──────────────────────────────────────────────────

export async function createTechLink(
  eventId: string,
  input: {
    title: string
    description?: string | null
    github_url?: string | null
    url?: string | null
    position?: number
  },
): Promise<{ link: TechLink }> {
  if (isRecapMockMode()) {
    const link: TechLink = {
      id: crypto.randomUUID(),
      event_id: eventId,
      title: input.title,
      description: input.description ?? null,
      github_url: input.github_url ?? null,
      url: input.url ?? null,
      position: input.position ?? 0,
    }
    updateMockRecap((draft) => {
      draft.links.push(link)
      draft.links.sort((a, b) => a.position - b.position)
    })
    return { link }
  }

  return apiFetch(`/api/events/${eventId}/links`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function updateTechLink(
  linkId: string,
  input: {
    title?: string
    description?: string | null
    github_url?: string | null
    url?: string | null
    position?: number
  },
): Promise<{ link: TechLink }> {
  if (isRecapMockMode()) {
    let updatedLink: TechLink | null = null
    updateMockRecap((draft) => {
      const target = draft.links.find((l) => l.id === linkId)
      if (!target) return
      if (input.title !== undefined) target.title = input.title
      if (input.description !== undefined) target.description = input.description
      if (input.github_url !== undefined) target.github_url = input.github_url
      if (input.url !== undefined) target.url = input.url
      if (input.position !== undefined) target.position = input.position
      draft.links.sort((a, b) => a.position - b.position)
      updatedLink = { ...target }
    })
    if (!updatedLink) {
      throw new RecapApiError('NOT_FOUND', 'Technical link not found', 404)
    }
    return { link: updatedLink }
  }

  return apiFetch(`/api/links/${linkId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function deleteTechLink(
  linkId: string,
): Promise<{ deleted: true; id: string }> {
  if (isRecapMockMode()) {
    updateMockRecap((draft) => {
      draft.links = draft.links
        .filter((l) => l.id !== linkId)
        .map((l, idx) => ({ ...l, position: idx }))
    })
    return { deleted: true, id: linkId }
  }

  return apiFetch(`/api/links/${linkId}`, { method: 'DELETE' })
}

// ── AD-02: Certificates ─────────────────────────────────────────────────────

export async function fetchMyCertificates(): Promise<{ certificates: CertificateItem[] }> {
  if (isRecapMockMode()) {
    const mine = getMockCertificatesState().filter(
      (c) => c.user_id === '33333333-3333-4333-8333-333333333331',
    )
    return { certificates: mine }
  }

  return apiFetch('/api/me/certificates')
}

export async function fetchEventCertificates(
  eventId: string,
): Promise<{ event_id: string; count: number; certificates: CertificateItem[] }> {
  if (isRecapMockMode()) {
    const list = getMockCertificatesState().filter((c) => c.event_id === eventId)
    return { event_id: eventId, count: list.length, certificates: list }
  }

  return apiFetch(`/api/events/${eventId}/certificates`)
}

export async function assignEventCertificates(
  eventId: string,
  assignments: { user_id: string; file_url: string }[],
): Promise<{ certificates?: CertificateItem[]; certificate?: CertificateItem }> {
  if (isRecapMockMode()) {
    const existing = getMockCertificatesState()
    const created: CertificateItem[] = []
    for (const item of assignments) {
      const attendee = DEMO_ATTENDEES.find((a) => a.user_id === item.user_id)
      const eligible = !attendee || attendee.rsvp_status === 'approved' || attendee.checked_in
      if (!eligible) {
        throw new RecapApiError(
          'NOT_APPROVED',
          `Attendee ${attendee?.name ?? item.user_id} is not approved or checked in.`,
          403,
        )
      }
      if (existing.some((c) => c.event_id === eventId && c.user_id === item.user_id)) {
        throw new RecapApiError(
          'CONFLICT',
          `Certificate already assigned to ${attendee?.name ?? item.user_id}.`,
          409,
        )
      }
      created.push({
        id: crypto.randomUUID(),
        event_id: eventId,
        user_id: item.user_id,
        file_url: item.file_url,
        issued_at: new Date().toISOString(),
        event: {
          id: eventId,
          title: getMockRecapState().event.title,
          banner_url: getMockRecapState().event.banner_url,
          venue: getMockRecapState().event.venue,
          starts_at: getMockRecapState().event.starts_at,
          ends_at: getMockRecapState().event.ends_at,
        },
        user: attendee
          ? {
              id: attendee.user_id,
              name: attendee.name,
              email: attendee.email,
              roll_number: attendee.roll_number,
            }
          : {
              id: item.user_id,
              name: 'Event Attendee',
              email: 'student@mjcet.ac.in',
              roll_number: null,
            },
      })
    }
    addMockCertificates(created)
    return assignments.length === 1 ? { certificate: created[0] } : { certificates: created }
  }

  const body =
    assignments.length === 1 ? assignments[0] : { assignments }

  return apiFetch(`/api/events/${eventId}/certificates`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}
