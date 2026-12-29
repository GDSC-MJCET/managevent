export type EventStatus = 'draft' | 'open' | 'live' | 'ended'
export type UserRole = 'student' | 'club_admin' | 'super_admin'

export interface GalleryItem {
  id: string
  event_id: string
  file_url: string
  caption: string | null
  position: number
}

export interface TechLink {
  id: string
  event_id: string
  title: string
  description: string | null
  github_url: string | null
  url: string | null
  position: number
}

export interface RecapSpeaker {
  id: string
  name: string
  bio: string | null
  photo_url: string | null
  topic: string | null
  links: Record<string, unknown> | null
  position: number
}

export interface LeaderboardEntry {
  rank: number
  user_id: string
  name: string
  quiz_points: number
  manual_points: number
  total_points: number
  last_answer_at: string | null
}

export interface RecapData {
  event: {
    id: string
    title: string
    description: string
    banner_url: string | null
    venue: string
    starts_at: string
    ends_at: string
    status: EventStatus
    club: {
      id: string
      name: string
      logo_url: string | null
    }
  }
  recap: {
    published: boolean
    published_at: string | null
  }
  gallery: GalleryItem[]
  links: TechLink[]
  speakers: RecapSpeaker[]
  leaderboard: {
    source: 'mock' | 'live'
    items: LeaderboardEntry[]
  }
}

export interface CertificateItem {
  id: string
  event_id: string
  user_id: string
  file_url: string
  issued_at: string
  event?: {
    id: string
    title: string
    banner_url: string | null
    venue: string
    starts_at: string
    ends_at: string
  }
  user?: {
    id: string
    name: string
    email: string
    roll_number: string | null
  }
}

export interface EligibleAttendee {
  user_id: string
  name: string
  email: string
  roll_number: string | null
  rsvp_status: 'approved' | 'waitlist' | 'pending'
  checked_in: boolean
}

export interface ApiEnvelope<T> {
  ok: true
  data: T
  error: null
}

export interface ApiErrorEnvelope {
  ok: false
  data: null
  error: {
    code: string
    message: string
  }
}
