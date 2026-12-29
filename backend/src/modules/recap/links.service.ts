import { prisma } from '../../db/index.js'
import { ApiError } from '../../lib/errors.js'
import type { CreateTechLinkBody, UpdateTechLinkBody } from './schema.js'

export interface SerializedTechLink {
  id: string
  event_id: string
  title: string
  description: string | null
  github_url: string | null
  url: string | null
  position: number
}

export function serializeTechLink(link: {
  id: string
  eventId: string
  title: string
  description: string | null
  githubUrl: string | null
  url: string | null
  position: number
}): SerializedTechLink {
  return {
    id: link.id,
    event_id: link.eventId,
    title: link.title,
    description: link.description,
    github_url: link.githubUrl,
    url: link.url,
    position: link.position,
  }
}

export class TechLinkService {
  /**
   * AD-03: Create a technical link for an ended event.
   * Ownership is checked before BR-P1 (RECAP_LOCKED).
   */
  async createTechLink(
    eventId: string,
    callerId: string,
    input: CreateTechLinkBody,
  ): Promise<{ link: SerializedTechLink }> {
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
        'Only the event club owner can add technical links',
      )
    }

    if (event.status !== 'ended') {
      throw new ApiError(
        'RECAP_LOCKED',
        'Recap is locked until the event has ended',
      )
    }

    const created = await prisma.techLink.create({
      data: {
        eventId,
        title: input.title,
        description: input.description ?? null,
        githubUrl: input.github_url ?? null,
        url: input.url ?? null,
        position: input.position,
      },
    })

    return { link: serializeTechLink(created) }
  }

  /**
   * AD-03: Update an existing technical link.
   */
  async updateTechLink(
    linkId: string,
    callerId: string,
    input: UpdateTechLinkBody,
  ): Promise<{ link: SerializedTechLink }> {
    const existing = await prisma.techLink.findUnique({
      where: { id: linkId },
      include: {
        event: { include: { club: true } },
      },
    })

    if (!existing) {
      throw new ApiError('NOT_FOUND', 'Technical link not found')
    }

    if (existing.event.club.ownerId !== callerId) {
      throw new ApiError(
        'FORBIDDEN',
        'Only the event club owner can modify this technical link',
      )
    }

    if (existing.event.status !== 'ended') {
      throw new ApiError(
        'RECAP_LOCKED',
        'Recap is locked until the event has ended',
      )
    }

    const data: {
      title?: string
      description?: string | null
      githubUrl?: string | null
      url?: string | null
      position?: number
    } = {}

    if (input.title !== undefined) data.title = input.title
    if (input.description !== undefined) data.description = input.description
    if (input.github_url !== undefined) data.githubUrl = input.github_url
    if (input.url !== undefined) data.url = input.url
    if (input.position !== undefined) data.position = input.position

    const updated = await prisma.techLink.update({
      where: { id: linkId },
      data,
    })

    return { link: serializeTechLink(updated) }
  }

  /**
   * AD-03: Delete a technical link.
   */
  async deleteTechLink(
    linkId: string,
    callerId: string,
  ): Promise<{ deleted: true; id: string }> {
    const existing = await prisma.techLink.findUnique({
      where: { id: linkId },
      include: {
        event: { include: { club: true } },
      },
    })

    if (!existing) {
      throw new ApiError('NOT_FOUND', 'Technical link not found')
    }

    if (existing.event.club.ownerId !== callerId) {
      throw new ApiError(
        'FORBIDDEN',
        'Only the event club owner can delete this technical link',
      )
    }

    if (existing.event.status !== 'ended') {
      throw new ApiError(
        'RECAP_LOCKED',
        'Recap is locked until the event has ended',
      )
    }

    await prisma.techLink.delete({
      where: { id: linkId },
    })

    return { deleted: true, id: linkId }
  }
}

export const techLinkService = new TechLinkService()
