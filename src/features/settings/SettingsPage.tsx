import { Moon } from 'lucide-react'
import { changeTheme } from '../../app/theme'
import { PageHeader } from '../../components/layout/AppShell'
import { Card, SectionHeader, Switch } from '../../components/ui'
import styles from './SettingsPage.module.scss'

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Ustawienia" />
      <SectionHeader title="Wygląd" />
      <Card className={styles.appearance}>
        <Moon size={21} aria-hidden="true" />
        <Switch
          label="Tryb ciemny"
          defaultChecked={document.documentElement.dataset.theme === 'dark'}
          onChange={(event) => changeTheme(event.currentTarget.checked)}
        />
      </Card>
    </>
  )
}
