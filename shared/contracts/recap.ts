import { z } from 'zod'

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const UuidSchema = z
  .string()
  .trim()
  .regex(UUID_REGEX, 'Must be a valid UUID')

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:'])
const GITHUB_HOSTS = new Set(['github.com', 'www.github.com', 'gist.github.com'])

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return ALLOWED_PROTOCOLS.has(parsed.protocol)
  } catch {
    return false
  }
}

function isGitHubUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) return false
    return GITHUB_HOSTS.has(parsed.hostname.toLowerCase())
  } catch {
    return false
  }
}

export const HttpUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL cannot be empty')
  .max(2048, 'URL must be 2048 characters or fewer')
  .refine(isHttpUrl, 'Must be a valid http:// or https:// URL')

export const GitHubUrlSchema = z
  .string()
  .trim()
  .min(1, 'GitHub URL cannot be empty')
  .max(2048, 'GitHub URL must be 2048 characters or fewer')
  .refine(
    isGitHubUrl,
    'Must be a valid GitHub http:// or https:// URL (github.com or gist.github.com)',
  )

// ── AD-03: Technical Links Schemas ──────────────────────────────────────────

export const CreateTechLinkBodySchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'title is required')
    .max(200, 'title must be 200 characters or fewer'),
  description: z
    .string()
    .trim()
    .max(1000, 'description must be 1000 characters or fewer')
    .nullable()
    .optional(),
  github_url: GitHubUrlSchema.nullable().optional(),
  url: HttpUrlSchema.nullable().optional(),
  position: z
    .number()
    .int('position must be an integer')
    .min(0, 'position must be a non-negative integer')
    .optional()
    .default(0),
})

export const UpdateTechLinkBodySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'title cannot be empty')
      .max(200, 'title must be 200 characters or fewer')
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, 'description must be 1000 characters or fewer')
      .nullable()
      .optional(),
    github_url: GitHubUrlSchema.nullable().optional(),
    url: HttpUrlSchema.nullable().optional(),
    position: z
      .number()
      .int('position must be an integer')
      .min(0, 'position must be a non-negative integer')
      .optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.github_url !== undefined ||
      data.url !== undefined ||
      data.position !== undefined,
    {
      message:
        'At least one of title, description, github_url, url, or position must be provided',
    },
  )

export const TechLinkResponseSchema = z.object({
  id: z.string().uuid(),
  event_id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  github_url: z.string().nullable(),
  url: z.string().nullable(),
  position: z.number().int().min(0),
})

// ── AD-04: Recap Aggregation & Publish Schemas ──────────────────────────────

export const PublishRecapBodySchema = z.object({
  published: z.boolean(),
})

export const RecapGalleryItemSchema = z.object({
  id: z.string().uuid(),
  event_id: z.string().uuid(),
  file_url: z.string(),
  caption: z.string().nullable(),
  position: z.number().int().min(0),
})

export const RecapSpeakerSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  bio: z.string().nullable(),
  photo_url: z.string().nullable(),
  topic: z.string().nullable(),
  links: z.record(z.string(), z.unknown()).nullable(),
  position: z.number().int().min(0),
})

export const LeaderboardEntryResponseSchema = z.object({
  rank: z.number().int().min(1),
  user_id: z.string(),
  name: z.string(),
  quiz_points: z.number().int(),
  manual_points: z.number().int(),
  total_points: z.number().int(),
  last_answer_at: z.string().datetime().nullable().optional(),
})

export const RecapResponseSchema = z.object({
  event: z.object({
    id: z.string().uuid(),
    title: z.string(),
    description: z.string(),
    banner_url: z.string().nullable(),
    venue: z.string(),
    starts_at: z.string().datetime(),
    ends_at: z.string().datetime(),
    status: z.enum(['draft', 'open', 'live', 'ended']),
    club: z.object({
      id: z.string().uuid(),
      name: z.string(),
      logo_url: z.string().nullable(),
    }),
  }),
  recap: z.object({
    published: z.boolean(),
    published_at: z.string().datetime().nullable(),
  }),
  gallery: z.array(RecapGalleryItemSchema),
  links: z.array(TechLinkResponseSchema),
  speakers: z.array(RecapSpeakerSchema),
  leaderboard: z.object({
    source: z.enum(['mock', 'live']),
    items: z.array(LeaderboardEntryResponseSchema),
  }),
})

// ── Inferred Types ──────────────────────────────────────────────────────────

export type CreateTechLinkBody = z.infer<typeof CreateTechLinkBodySchema>
export type UpdateTechLinkBody = z.infer<typeof UpdateTechLinkBodySchema>
export type TechLinkResponse = z.infer<typeof TechLinkResponseSchema>

export type PublishRecapBody = z.infer<typeof PublishRecapBodySchema>
export type RecapGalleryItem = z.infer<typeof RecapGalleryItemSchema>
export type RecapSpeaker = z.infer<typeof RecapSpeakerSchema>
export type LeaderboardEntryResponse = z.infer<typeof LeaderboardEntryResponseSchema>
export type RecapResponse = z.infer<typeof RecapResponseSchema>

export interface ApiResponse<T> {
  ok: true
  data: T
  error: null
}

export interface ApiErrorResponse {
  ok: false
  data: null
  error: {
    code: string
    message: string
  }
}
