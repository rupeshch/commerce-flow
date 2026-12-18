import type { ComponentPropsWithoutRef } from 'react'
import styles from './Button.module.css'

export function Button({
  children,
  className = '',
  type = 'button',
  ...props
}: ComponentPropsWithoutRef<'button'>) {
  return (
    <button {...props} type={type} className={`${styles.button} ${className}`}>
      {children}
    </button>
  )
}
