import { NavLink } from 'react-router'
import { routes } from '../../app/router/routes'
import styles from './BottomNavigation.module.scss'

export function BottomNavigation() {
  return (
    <nav aria-label="Nawigacja główna" className={styles.navigation}>
      {routes.map(({ path, label, Icon }) => (
        <NavLink key={path} to={path} end={path === '/'} className={styles.link}>
          <Icon aria-hidden="true" size={23} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
