/** Mirrors the backend response shapes (backend/src/modules/events/events.contracts.ts). */

export type EventStatus = 'draft' | 'open' | 'live' | 'ended'
export type ApprovalMode = 'auto_until_full' | 'manual'

export interface ClubSummary {
  id: string
  name: string
  logo_url: string | null
}

export interface EventCardData {
  id: string
  club: ClubSummary
  title: string
  banner_url: string | null
  venue: string
  starts_at: string
  ends_at: string
  status: EventStatus
  is_paid: boolean
  price: number | null
  capacity: number
  seats_left: number
}

export interface EventDetailData extends EventCardData {
  description: string
  approval_mode: ApprovalMode
  qr_url: string | null
  created_at: string
  is_owner: boolean
}

/** Fields from the speakers table (README section 5). Owned by Ayub (AB-06). */
export interface Speaker {
  id: string
  name: string
  bio: string | null
  photo_url: string | null
  topic: string | null
  position: number
}

export interface Page<T> {
  items: T[]
  page: number
  limit: number
  total: number
}

export interface ListEventsParams {
  q?: string
  club?: string
  from?: string
  to?: string
  paid?: boolean
  page?: number
  limit?: number
}
export interface EventInput {
  title: string
  description: string
  banner_url: string | null
  venue: string
  starts_at: string
  ends_at: string
  capacity: number
  approval_mode: ApprovalMode
  is_paid: boolean
  price: number | null
  qr_url: string | null
}

export interface Doubt {
  id: string
  event_id: string
  text: string
  status: 'open' | 'answered'
  answer: string | null
  pinned: boolean
  votes: number
  created_at: string
  has_voted: boolean
  is_mine: boolean
  author_name: string | null
}
