import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { prisma } from '../../db/index.js'
import { ApiError } from '../../lib/errors.js'
import {
  serializeTechLink,
  type SerializedTechLink,
} from './links.service.js'

export interface SerializedGalleryItem {
  id: string
  event_id: string
  file_url: string
  caption: string | null
  position: number
}

export interface SerializedLeaderboardEntry {
  rank: number
  user_id: string
  name: string
  quiz_points: number
  manual_points: number
  total_points: number
  last_answer_at: string | null
}

export interface SerializedRecapSpeaker {
  id: string
  name: string
  bio: string | null
  photo_url: string | null
  topic: string | null
  links: Record<string, unknown> | null
  position: number
}

export interface SerializedRecap {
  event: {
    id: string
    title: string
    description: string
    banner_url: string | null
    venue: string
    starts_at: string
    ends_at: string
    status: 'draft' | 'open' | 'live' | 'ended'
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
  gallery: SerializedGalleryItem[]
  links: SerializedTechLink[]
  speakers: SerializedRecapSpeaker[]
  leaderboard: {
    source: 'mock' | 'live'
    items: SerializedLeaderboardEntry[]
  }
}

function serializeGalleryItem(item: {
  id: string
  eventId: string
  fileUrl: string
  caption: string | null
  position: number
}): SerializedGalleryItem {
  return {
    id: item.id,
    event_id: item.eventId,
    file_url: item.fileUrl,
    caption: item.caption,
    position: item.position,
  }
}

const currentDir = path.dirname(fileURLToPath(import.meta.url))
let cachedMockLeaderboard: SerializedLeaderboardEntry[] | null = null

/**
 * Reads placeholder leaderboard data from shared/mocks/leaderboard-get.json
 * until Amar's AM-05 GET /api/events/:id/leaderboard endpoint lands.
 */
async function loadMockLeaderboard(): Promise<SerializedLeaderboardEntry[]> {
  if (cachedMockLeaderboard) {
    return cachedMockLeaderboard
  }

  const candidatePaths = [
    path.resolve(currentDir, '../../../../shared/mocks/leaderboard-get.json'),
    path.resolve(currentDir, '../../../../../shared/mocks/leaderboard-get.json'),
  ]

  for (const filePath of candidatePaths) {
    try {
      const raw = await fs.readFile(filePath, 'utf8')
      const parsed = JSON.parse(raw) as {
        response?: { data?: { items?: SerializedLeaderboardEntry[] } }
      }
      const items = parsed.response?.data?.items
      if (Array.isArray(items)) {
        cachedMockLeaderboard = items.map((item) => ({
          ...item,
          last_answer_at: item.last_answer_at ?? null,
        }))
        return cachedMockLeaderboard
      }
    } catch {
      // Try next candidate path
    }
  }

  return []
}

function normalizeSpeakerLinks(
  links: unknown,
): Record<string, unknown> | null {
  if (links && typeof links === 'object' && !Array.isArray(links)) {
    return links as Record<string, unknown>
  }
  return null
}

export class RecapService {
  /**
   * AD-04: Aggregated event recap payload.
   * - BR-E4: Draft events are invisible to non-owners (404 NOT_FOUND).
   * - BR-P1: Unlocks only when event.status === 'ended' (409 RECAP_LOCKED).
   * - BR-P2: Unpublished recap is visible only to the owning club admin (403 FORBIDDEN for others).
   * - Speakers are read from Ayub's `speakers` table.
   * - Leaderboard is read from shared/mocks/leaderboard-get.json until AM-05 lands.
   */
  async getEventRecap(
    eventId: string,
    callerId?: string,
  ): Promise<SerializedRecap> {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        club: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            ownerId: true,
          },
        },
        recapSettings: true,
        galleryItems: { orderBy: { position: 'asc' } },
        techLinks: { orderBy: { position: 'asc' } },
        speakers: { orderBy: { position: 'asc' } },
      },
    })

    if (!event) {
      throw new ApiError('NOT_FOUND', 'Event not found')
    }

    const isOwner = Boolean(callerId && event.club.ownerId === callerId)

    if (event.status === 'draft' && !isOwner) {
      throw new ApiError('NOT_FOUND', 'Event not found')
    }

    if (event.status !== 'ended') {
      throw new ApiError(
        'RECAP_LOCKED',
        'Recap is locked until the event has ended',
      )
    }

    const isPublished = Boolean(event.recapSettings?.published)

    if (!isPublished && !isOwner) {
      throw new ApiError(
        'FORBIDDEN',
        'This recap has not been published yet',
      )
    }

    const leaderboardItems = await loadMockLeaderboard()

    return {
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        banner_url: event.bannerUrl,
        venue: event.venue,
        starts_at: event.startsAt.toISOString(),
        ends_at: event.endsAt.toISOString(),
        status: event.status,
        club: {
          id: event.club.id,
          name: event.club.name,
          logo_url: event.club.logoUrl,
        },
      },
      recap: {
        published: isPublished,
        published_at: event.recapSettings?.publishedAt
          ? event.recapSettings.publishedAt.toISOString()
          : null,
      },
      gallery: event.galleryItems.map(serializeGalleryItem),
      links: event.techLinks.map(serializeTechLink),
      speakers: event.speakers.map((s) => ({
        id: s.id,
        name: s.name,
        bio: s.bio,
        photo_url: s.photoUrl,
        topic: s.topic,
        links: normalizeSpeakerLinks(s.links),
        position: s.position,
      })),
      leaderboard: {
        source: 'mock',
        items: leaderboardItems,
      },
    }
  }

  /**
   * AD-04: Publish or unpublish an ended event's recap.
   * Ownership checked before BR-P1 (RECAP_LOCKED).
   */
  async setRecapPublished(
    eventId: string,
    callerId: string,
    published: boolean,
  ): Promise<{
    event_id: string
    published: boolean
    published_at: string | null
  }> {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: { club: true },
    })

    if (!event) {
      throw new ApiError('NOT_FOUND', 'Event not found')
    }

    if (event.club.ownerId !== callerId) {
      throw new ApiError(
        'FORBIDDEN',
        'Only the event club owner can publish or unpublish the recap',
      )
    }

    if (event.status !== 'ended') {
      throw new ApiError(
        'RECAP_LOCKED',
        'Recap is locked until the event has ended',
      )
    }

    const publishedAt = published ? new Date() : null

    const settings = await prisma.recapSettings.upsert({
      where: { eventId },
      create: {
        eventId,
        published,
        publishedAt,
      },
      update: {
        published,
        publishedAt,
      },
    })

    return {
      event_id: settings.eventId,
      published: settings.published,
      published_at: settings.publishedAt
        ? settings.publishedAt.toISOString()
        : null,
    }
  }
}

export const recapService = new RecapService()
