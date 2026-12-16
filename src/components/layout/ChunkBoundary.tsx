import { Component, type ReactNode } from 'react'
import { Button } from '../ui'
import { busy } from '../../app/updateSafety'

export class ChunkBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert">
        <p>
          Nie można wczytać części aplikacji. Sprawdź połączenie z internetem i odśwież Daily. Nie
          usuwaj danych witryny.
        </p>
        <Button
          onClick={() => {
            if (!busy()) window.location.reload()
          }}
        >
          Odśwież aplikację
        </Button>
      </div>
    )
  }
}
