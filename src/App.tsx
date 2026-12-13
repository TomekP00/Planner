import { Navigate, Route, Routes } from 'react-router'
import { routes } from './app/router/routes'
import { AppShell } from './components/layout/AppShell'

export function App() {
  return (
    <AppShell>
      <Routes>
        {routes.map(({ path, Page }) => (
          <Route key={path} path={path} element={<Page />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}
