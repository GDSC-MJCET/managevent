import type {
  CertificateItem,
  EligibleAttendee,
  EventStatus,
  RecapData,
} from './types'

export const DEMO_EVENT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function svgPoster(title: string, subtitle: string, bg1: string, bg2: string): string {
  const safeTitle = escapeXml(title)
  const safeSubtitle = escapeXml(subtitle)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#g)"/>
    <text x="52" y="218" fill="#ffffff" font-family="system-ui,sans-serif" font-size="36" font-weight="700">${safeTitle}</text>
    <text x="52" y="260" fill="#cbd5e1" font-family="system-ui,sans-serif" font-size="20">${safeSubtitle}</text>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const INITIAL_DEMO_RECAP: RecapData = {
  event: {
    id: DEMO_EVENT_ID,
    title: 'Build With AI Workshop 2026',
    description:
      'A hands-on MJCET session covering structured prompting, retrieval-augmented generation, evaluation workflows, and rapid team prototyping.',
    banner_url: svgPoster('Build With AI 2026', 'Ghulam Ahmed Auditorium · Nov 16', '#1e293b', '#475569'),
    venue: 'Ghulam Ahmed Auditorium',
    starts_at: '2026-11-16T09:30:00.000Z',
    ends_at: '2026-11-16T16:30:00.000Z',
    status: 'ended',
    club: {
      id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      name: 'GDSC MJCET',
      logo_url: null,
    },
  },
  recap: {
    published: true,
    published_at: '2026-11-17T10:00:00.000Z',
  },
  gallery: [
    {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
      event_id: DEMO_EVENT_ID,
      file_url: svgPoster('Opening Keynote', '180+ attendees packed the main hall', '#1e293b', '#334155'),
      caption: 'Opening keynote on practical LLM evaluation',
      position: 0,
    },
    {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2',
      event_id: DEMO_EVENT_ID,
      file_url: svgPoster('Hands-On Sprint', 'Teams building RAG prototypes', '#334155', '#475569'),
      caption: 'Student teams building prototypes during the afternoon sprint',
      position: 1,
    },
    {
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3',
      event_id: DEMO_EVENT_ID,
      file_url: svgPoster('Live Demo Showcase', 'Top 5 projects on stage', '#0f172a', '#334155'),
      caption: 'Final demo showcase and live quiz awards',
      position: 2,
    },
  ],
  links: [
    {
      id: '88888888-8888-4888-8888-888888888881',
      event_id: DEMO_EVENT_ID,
      title: 'Build With AI Starter Repo',
      description: 'TypeScript and Python starter notebooks used during the workshop.',
      github_url: 'https://github.com/GDSC-MJCET/build-with-ai-starter',
      url: 'https://developers.google.com/community',
      position: 0,
    },
    {
      id: '88888888-8888-4888-8888-888888888882',
      event_id: DEMO_EVENT_ID,
      title: 'Prompt Evaluation Rubric',
      description: 'Checklists and example eval cases for testing workshop prototypes.',
      github_url: 'https://gist.github.com/gdsc-mjcet/eval-rubric',
      url: 'https://ai.google.dev/gemini-api/docs',
      position: 1,
    },
  ],
  speakers: [
    {
      id: '99999999-9999-4999-8999-999999999991',
      name: 'Riya Deshmukh',
      bio: 'ML Engineer focused on applied generative AI and evaluation harnesses.',
      photo_url: null,
      topic: 'Practical Evaluation for LLM Apps',
      links: {
        github: 'https://github.com/riyadeshmukh',
        linkedin: 'https://linkedin.com/in/riyadeshmukh',
      },
      position: 0,
    },
    {
      id: '99999999-9999-4999-8999-999999999992',
      name: 'Arjun Nair',
      bio: 'Staff Software Engineer building developer tooling and cloud platforms.',
      photo_url: null,
      topic: 'From Notebook to Deployed API',
      links: {
        github: 'https://github.com/arjunnair',
      },
      position: 1,
    },
  ],
  leaderboard: {
    source: 'mock',
    items: [
      {
        rank: 1,
        user_id: '33333333-3333-4333-8333-333333333331',
        name: 'Amina Fatima',
        quiz_points: 240,
        manual_points: 30,
        total_points: 270,
        last_answer_at: '2026-11-16T15:12:04.000Z',
      },
      {
        rank: 2,
        user_id: '33333333-3333-4333-8333-333333333332',
        name: 'Zaid Ahmed',
        quiz_points: 220,
        manual_points: 20,
        total_points: 240,
        last_answer_at: '2026-11-16T15:10:42.000Z',
      },
      {
        rank: 2,
        user_id: '33333333-3333-4333-8333-333333333333',
        name: 'Sara Khan',
        quiz_points: 240,
        manual_points: 0,
        total_points: 240,
        last_answer_at: '2026-11-16T15:11:19.000Z',
      },
      {
        rank: 4,
        user_id: '33333333-3333-4333-8333-333333333334',
        name: 'Bilal Siddiqui',
        quiz_points: 185,
        manual_points: 10,
        total_points: 195,
        last_answer_at: '2026-11-16T15:14:55.000Z',
      },
      {
        rank: 5,
        user_id: '33333333-3333-4333-8333-333333333335',
        name: 'Hiba Mirza',
        quiz_points: 160,
        manual_points: 0,
        total_points: 160,
        last_answer_at: '2026-11-16T15:15:30.000Z',
      },
    ],
  },
}

export const INITIAL_DEMO_CERTIFICATES: CertificateItem[] = [
  {
    id: '77777777-7777-4777-8777-777777777771',
    event_id: DEMO_EVENT_ID,
    user_id: '33333333-3333-4333-8333-333333333331',
    file_url: svgPoster('Certificate of Participation', 'Awarded to Amina Fatima', '#1e293b', '#334155'),
    issued_at: '2026-11-19T17:00:00.000Z',
    event: {
      id: DEMO_EVENT_ID,
      title: 'Build With AI Workshop 2026',
      banner_url: INITIAL_DEMO_RECAP.event.banner_url,
      venue: 'Ghulam Ahmed Auditorium',
      starts_at: '2026-11-16T09:30:00.000Z',
      ends_at: '2026-11-16T16:30:00.000Z',
    },
    user: {
      id: '33333333-3333-4333-8333-333333333331',
      name: 'Amina Fatima',
      email: 'amina@mjcet.ac.in',
      roll_number: '1604-22-733-012',
    },
  },
]

export const DEMO_ATTENDEES: EligibleAttendee[] = [
  {
    user_id: '33333333-3333-4333-8333-333333333331',
    name: 'Amina Fatima',
    email: 'amina@mjcet.ac.in',
    roll_number: '1604-22-733-012',
    rsvp_status: 'approved',
    checked_in: true,
  },
  {
    user_id: '33333333-3333-4333-8333-333333333332',
    name: 'Zaid Ahmed',
    email: 'zaid@mjcet.ac.in',
    roll_number: '1604-22-733-029',
    rsvp_status: 'approved',
    checked_in: true,
  },
  {
    user_id: '33333333-3333-4333-8333-333333333333',
    name: 'Sara Khan',
    email: 'sara@mjcet.ac.in',
    roll_number: '1604-22-733-041',
    rsvp_status: 'waitlist',
    checked_in: true,
  },
  {
    user_id: '33333333-3333-4333-8333-333333333334',
    name: 'Bilal Siddiqui',
    email: 'bilal@mjcet.ac.in',
    roll_number: '1604-22-733-058',
    rsvp_status: 'pending',
    checked_in: false,
  },
]

// In-memory mock store for interactive offline preview (AD-05/06/07)
let recapState: RecapData = structuredClone(INITIAL_DEMO_RECAP)
let certState: CertificateItem[] = structuredClone(INITIAL_DEMO_CERTIFICATES)

export function getMockRecapState(): RecapData {
  return structuredClone(recapState)
}

export function updateMockRecap(mutator: (draft: RecapData) => void): RecapData {
  const next = structuredClone(recapState)
  mutator(next)
  recapState = next
  return structuredClone(recapState)
}

export function setMockEventStatus(status: EventStatus): RecapData {
  return updateMockRecap((draft) => {
    draft.event.status = status
  })
}

export function getMockCertificatesState(): CertificateItem[] {
  return structuredClone(certState)
}

export function addMockCertificates(items: CertificateItem[]): CertificateItem[] {
  certState = [...items, ...certState]
  return structuredClone(certState)
}

export function createMockUploadedUrl(file: File): string {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return URL.createObjectURL(file)
  }
  return svgPoster(file.name, 'Mock uploaded file', '#334155', '#475569')
}
