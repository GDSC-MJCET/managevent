import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ClubEventsPage } from './pages/Clubeventspage'
import { DiscoverPage } from './pages/DiscoverPage'
import { AudienceDoubtsPage, ClubDoubtsPage } from './pages/Doubtspage'
import { EditEventPage } from './pages/Editeventpage'
import { EventDetailPage } from './pages/EventDetailPage'
import { NewEventPage } from './pages/Neweventpage'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: false } },
})

/**
 * Self-contained shell for developing the Events pages on their own.
 * When the team's real router and providers exist, mount these two routes there instead.
 */
export default function EventsApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DiscoverPage />} />
          <Route path="/events/:id" element={<EventDetailPage />} />
          <Route path="/events/:id/doubts" element={<AudienceDoubtsPage />} />
          <Route path="/club/events" element={<ClubEventsPage />} />
          <Route path="/club/events/new" element={<NewEventPage />} />
          <Route path="/club/events/:id/edit" element={<EditEventPage />} />
          <Route path="/club/events/:id/doubts" element={<ClubDoubtsPage />} />
          <Route path="*" element={<p className="p-10">Page not found</p>} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}