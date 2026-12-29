import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as doubts from '../../src/modules/events/doubts.contracts.js'
import * as events from '../../src/modules/events/events.contracts.js'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const mock = (name: string) => JSON.parse(read(`../../../shared/mocks/${name}.json`))

describe('shared/contracts/events.ts', () => {
  it.each(['events', 'doubts'])('matches the backend %s contracts', (name) => {
    const source = read(`../../src/modules/events/${name}.contracts.ts`)
    const code = source.slice(source.indexOf("import { z } from 'zod'") + "import { z } from 'zod'".length).trim()
    expect(read('../../../shared/contracts/events.ts')).toContain(code)
  })
})

describe('shared/mocks match the contracts', () => {
  it.each([
    ['events-post', events.createEventBody, events.eventDetailSchema],
    ['events-get', null, events.paginated(events.eventCardSchema)],
    ['event-get', null, events.eventDetailSchema],
    ['event-patch', events.updateEventBody, events.eventDetailSchema],
    ['event-status-patch', events.changeStatusBody, events.eventDetailSchema],
    ['club-events-get', null, events.paginated(events.eventCardSchema)],
    ['event-doubts-post', doubts.createDoubtBody, doubts.doubtViewSchema],
    ['event-doubts-get', null, events.paginated(doubts.doubtViewSchema)],
    ['doubt-vote-post', null, doubts.doubtViewSchema],
    ['doubt-patch', doubts.moderateDoubtBody, doubts.doubtViewSchema],
  ] as const)('%s', (name, request, data) => {
    const { request: body, response } = mock(name)
    if (request) expect(() => request.parse(body)).not.toThrow()
    expect(() => data.strict().parse(response.data)).not.toThrow()
  })
})
