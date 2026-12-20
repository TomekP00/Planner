import { useEffect, useState } from 'react'
import { subscribeToReplacement } from './app/transfers'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { routes } from './app/router/routes'
import { AppShell } from './components/layout/AppShell'
import { ChunkBoundary } from './components/layout/ChunkBoundary'

export function App() {
  const location = useLocation()
  const [revision, setRevision] = useState(0)
  // Discard drafts and selections if another tab replaces the local dataset.
  useEffect(() => subscribeToReplacement(() => setRevision((value) => value + 1)), [])
  return (
    <AppShell>
      <Routes key={revision} location={location}>
        {routes.map(({ path, Page }) => (
          <Route
            key={path}
            path={path}
            element={
              <ChunkBoundary key={path}>
                <Page />
              </ChunkBoundary>
            }
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}
