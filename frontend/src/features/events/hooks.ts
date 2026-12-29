import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'
import type { EventInput, EventStatus, ListEventsParams } from './types'

export function useEvents(params: ListEventsParams) {
  return useQuery({
    queryKey: ['events', 'list', params],
    queryFn: () => api.listEvents(params),
    placeholderData: keepPreviousData,
  })
}

export function useEvent(id: string | undefined) {
  return useQuery({
    queryKey: ['events', 'detail', id],
    queryFn: () => api.getEvent(id as string),
    enabled: Boolean(id),
  })
}
export function useSpeakers(eventId: string) {
  return useQuery({
    queryKey: ['speakers', eventId],
    queryFn: () => api.listSpeakers(eventId),
    retry: false,
  })
}

export function useFeedClubs() {
  return useQuery({ queryKey: ['events', 'clubs'], queryFn: api.listFeedClubs })
}

export function useClubEvents(clubId: string, status?: EventStatus) {
  return useQuery({
    queryKey: ['events', 'club', clubId, status],
    queryFn: () => api.listClubEvents(clubId, status),
  })
}

/** Every event write refreshes the feed, detail and club lists. */
function useEventMutation<V, R>(mutationFn: (input: V) => Promise<R>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: ['events'] }),
  })
}

export const useCreateEvent = () => useEventMutation(api.createEvent)
export const useUpdateEvent = (id: string) =>
  useEventMutation((input: EventInput) => api.updateEvent(id, input))
export const useChangeStatus = (id: string) =>
  useEventMutation((status: EventStatus) => api.changeStatus(id, status))
export const useDeleteEvent = (id: string) => useEventMutation(() => api.deleteEvent(id))

/** Polls every 5s until Amar's useSocket (AM-06) lands. */
export function useDoubts(eventId: string) {
  return useQuery({
    queryKey: ['doubts', eventId],
    queryFn: () => api.listDoubts(eventId),
    refetchInterval: 5000,
  })
}

export function useDoubtActions(eventId: string) {
  const client = useQueryClient()
  const onSettled = () => client.invalidateQueries({ queryKey: ['doubts', eventId] })
  return {
    ask: useMutation({ mutationFn: (text: string) => api.askDoubt(eventId, text), onSettled }),
    vote: useMutation({ mutationFn: api.voteDoubt, onSettled }),
    moderate: useMutation({
      mutationFn: (v: { id: string; answer?: string; pinned?: boolean }) =>
        api.moderateDoubt(v.id, { answer: v.answer, pinned: v.pinned }),
      onSettled,
    }),
  }
}
