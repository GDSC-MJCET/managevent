import type { EventDetailData } from './types'

const gdsc = { id: 'club-gdsc', name: 'GDSC MJCET', logo_url: null }
const ieee = { id: 'club-ieee', name: 'IEEE MJCET', logo_url: null }
const cultural = { id: 'club-culture', name: 'Cultural Club', logo_url: null }

function event(
  partial: Partial<EventDetailData> & Pick<EventDetailData, 'id' | 'title' | 'club' | 'starts_at' | 'ends_at'>,
): EventDetailData {
  return {
    banner_url: null,
    venue: 'Seminar Hall',
    status: 'open',
    is_paid: false,
    price: null,
    capacity: 100,
    seats_left: 100,
    description: 'Details coming soon.',
    approval_mode: 'auto_until_full',
    qr_url: null,
    created_at: '2026-11-01T09:00:00.000Z',
    is_owner: false,
    ...partial,
  }
}

/** Dummy events. Includes one draft so the "students never see drafts" rule can be seen working. */
export const mockEvents: EventDetailData[] = [
  event({
    id: 'e1',
    title: 'Intro to Docker Workshop',
    club: gdsc,
    venue: 'CS Lab 2',
    starts_at: '2026-12-01T10:00:00.000Z',
    ends_at: '2026-12-01T13:00:00.000Z',
    capacity: 60,
    seats_left: 24,
    description: 'A hands-on session on containers: images, volumes and docker compose. Bring your laptop.',
  }),
  event({
    id: 'e2',
    title: 'Web3 Hack Night',
    club: ieee,
    venue: 'Main Auditorium',
    starts_at: '2026-12-05T17:00:00.000Z',
    ends_at: '2026-12-06T05:00:00.000Z',
    is_paid: true,
    price: 150,
    qr_url: 'https://example.com/qr.png',
    capacity: 80,
    seats_left: 0,
    approval_mode: 'manual',
    description: 'A 12-hour overnight hackathon. Teams of up to 4. Snacks included.',
  }),
  event({
    id: 'e3',
    title: 'Live Quiz: Tech Trivia',
    club: gdsc,
    venue: 'Seminar Hall',
    status: 'live',
    starts_at: '2026-11-08T14:00:00.000Z',
    ends_at: '2026-11-08T16:00:00.000Z',
    capacity: 120,
    seats_left: 9,
    description: 'Happening now! Join the live room to play and ask doubts.',
  }),
  event({
    id: 'e4',
    title: 'Cultural Night 2026',
    club: cultural,
    venue: 'Open Air Theatre',
    starts_at: '2026-12-12T18:00:00.000Z',
    ends_at: '2026-12-12T22:00:00.000Z',
    is_paid: true,
    price: 100,
    qr_url: 'https://example.com/qr.png',
    capacity: 300,
    seats_left: 187,
    description: 'Music, dance and drama performances by MJCET students.',
  }),
  event({
    id: 'e5',
    title: 'Resume Review Clinic',
    club: ieee,
    status: 'ended',
    venue: 'Placement Cell',
    starts_at: '2026-10-20T11:00:00.000Z',
    ends_at: '2026-10-20T13:00:00.000Z',
    capacity: 40,
    seats_left: 0,
    description: 'Seniors reviewed resumes one to one. Recap coming soon.',
  }),
  event({
    id: 'e6',
    title: 'Secret Draft Event',
    club: gdsc,
    status: 'draft',
    starts_at: '2027-01-10T10:00:00.000Z',
    ends_at: '2027-01-10T12:00:00.000Z',
    description: 'Drafts must never appear in the public feed.',
  }),
]