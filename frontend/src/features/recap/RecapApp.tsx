import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import App from '../../App'
import { DEMO_EVENT_ID } from './mock-data'
import { ClubCertificatesPage } from './pages/ClubCertificatesPage'
import { MyCertificatesPage } from './pages/MyCertificatesPage'
import { RecapEditorPage } from './pages/RecapEditorPage'
import { RecapPage } from './pages/RecapPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: false,
    },
  },
})

function HomeWithRecapLinks() {
  return (
    <>
      <div className="border-b border-slate-200 bg-slate-900 px-4 py-2 text-center text-xs font-medium text-slate-100">
        Recap pages:{' '}
        <Link to={`/events/${DEMO_EVENT_ID}/recap`} className="underline hover:text-white">
          Public recap
        </Link>{' '}
        ·{' '}
        <Link to={`/club/events/${DEMO_EVENT_ID}/recap/edit`} className="underline hover:text-white">
          Editor
        </Link>{' '}
        ·{' '}
        <Link to={`/club/events/${DEMO_EVENT_ID}/certificates`} className="underline hover:text-white">
          Assign certificates
        </Link>{' '}
        ·{' '}
        <Link to="/me/certificates" className="underline hover:text-white">
          My certificates
        </Link>
      </div>
      <App />
    </>
  )
}

/**
 * Self-contained shell for developing the Recap pages (AD-05 to AD-07).
 * When the team's unified router lands, mount these routes there instead.
 */
export default function RecapApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeWithRecapLinks />} />
          <Route path="/events/:id/recap" element={<RecapPage />} />
          <Route path="/club/events/:id/recap/edit" element={<RecapEditorPage />} />
          <Route path="/club/events/:id/certificates" element={<ClubCertificatesPage />} />
          <Route path="/me/certificates" element={<MyCertificatesPage />} />
          <Route path="*" element={<p className="p-10 text-slate-600">Page not found</p>} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
