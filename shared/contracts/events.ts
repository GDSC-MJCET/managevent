/**
 * events contract: AY-01, AY-02, AY-03. Owner: Ayesha.
 * A copy of backend/src/modules/events/{events,doubts}.contracts.ts, because the
 * backend cannot yet import from shared/ (no workspaces). Change both together;
 * backend/tests/events/contracts.test.ts fails if they drift.
 */
import { z } from 'zod'

/**
 * Contracts for the Events module (AY-01, AY-02).
 * Request bodies, query strings and response shapes live here so the
 * client can import the same schemas later.
 * Copied to shared/contracts/events.ts. Change both together.
 */

export const EVENT_STATUSES = ['draft', 'open', 'live', 'ended'] as const
export const PUBLIC_EVENT_STATUSES = ['open', 'live', 'ended'] as const
export const APPROVAL_MODES = ['auto_until_full', 'manual'] as const

export type EventStatusValue = (typeof EVENT_STATUSES)[number]

const isoDateTime = z.iso.datetime({ offset: true })

const price = z
  .number()
  .positive()
  .max(100_000)
  .refine((v) => Math.round(v * 100) / 100 === v, 'Price can have at most 2 decimal places')

// ---------- Requests ----------

export const idParams = z.object({ id: z.uuid() })

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export const listEventsQuery = paginationQuery
  .extend({
    q: z.string().trim().min(1).max(100).optional(),
    club: z.uuid().optional(),
    from: isoDateTime.optional(),
    to: isoDateTime.optional(),
    paid: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
  })
  .refine((q) => !q.from || !q.to || new Date(q.from) <= new Date(q.to), {
    message: 'from must not be after to',
    path: ['from'],
  })

export const listClubEventsQuery = paginationQuery.extend({
  status: z.enum(EVENT_STATUSES).optional(),
})

const eventFields = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(1).max(5000),
  banner_url: z.url().nullish(),
  venue: z.string().trim().min(1).max(200),
  starts_at: isoDateTime,
  ends_at: isoDateTime,
  capacity: z.number().int().min(1).max(100_000),
  approval_mode: z.enum(APPROVAL_MODES),
  is_paid: z.boolean(),
  price: price.nullish(),
  qr_url: z.url().nullish(),
})

export const createEventBody = eventFields.extend({
  approval_mode: z.enum(APPROVAL_MODES).default('auto_until_full'),
  is_paid: z.boolean().default(false),
})

export const updateEventBody = eventFields
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field to update')

export const changeStatusBody = z.object({ status: z.enum(EVENT_STATUSES) })

export type CreateEventBody = z.infer<typeof createEventBody>
export type UpdateEventBody = z.infer<typeof updateEventBody>
export type ListEventsQuery = z.infer<typeof listEventsQuery>
export type ListClubEventsQuery = z.infer<typeof listClubEventsQuery>

// ---------- Responses ----------

const clubSummary = z.object({
  id: z.uuid(),
  name: z.string(),
  logo_url: z.string().nullable(),
})

export const eventCardSchema = z.object({
  id: z.uuid(),
  club: clubSummary,
  title: z.string(),
  banner_url: z.string().nullable(),
  venue: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
  status: z.enum(EVENT_STATUSES),
  is_paid: z.boolean(),
  price: z.number().nullable(),
  capacity: z.number().int(),
  seats_left: z.number().int(),
})

export const eventDetailSchema = eventCardSchema.extend({
  description: z.string(),
  approval_mode: z.enum(APPROVAL_MODES),
  qr_url: z.string().nullable(),
  created_at: z.string(),
  is_owner: z.boolean(),
})

export const paginated = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
  })

export type EventCard = z.infer<typeof eventCardSchema>
export type EventDetail = z.infer<typeof eventDetailSchema>
export type Page<T> = { items: T[]; page: number; limit: number; total: number }

// ========== Doubts ==========

/** Contracts for the Live Doubts Board (AY-03). */

export const DOUBT_STATUSES = ['open', 'answered'] as const

export const createDoubtBody = z.object({
  text: z.string().trim().min(3).max(500),
})

export const moderateDoubtBody = z
  .object({
    answer: z.string().trim().min(1).max(2000).optional(),
    pinned: z.boolean().optional(),
  })
  .refine(
    (body) => body.answer !== undefined || body.pinned !== undefined,
    'Send an answer or a pinned flag',
  )

export const listDoubtsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

export type CreateDoubtBody = z.infer<typeof createDoubtBody>
export type ModerateDoubtBody = z.infer<typeof moderateDoubtBody>
export type ListDoubtsQuery = z.infer<typeof listDoubtsQuery>

/**
 * Sent to everyone in the room via doubt:new / doubt:update.
 * It has no per-viewer fields, so one payload is safe for the whole room.
 */
export const doubtBroadcastSchema = z.object({
  id: z.uuid(),
  event_id: z.uuid(),
  text: z.string(),
  status: z.enum(DOUBT_STATUSES),
  answer: z.string().nullable(),
  pinned: z.boolean(),
  votes: z.number().int(),
  created_at: z.string(),
})

/** Returned by REST: the broadcast fields plus what depends on who is asking. */
export const doubtViewSchema = doubtBroadcastSchema.extend({
  has_voted: z.boolean(),
  is_mine: z.boolean(),
  /** Only the owning club sees who asked. */
  author_name: z.string().nullable(),
})

export type DoubtBroadcast = z.infer<typeof doubtBroadcastSchema>
export type DoubtView = z.infer<typeof doubtViewSchema>
