import { useId } from 'react'
import type { ComponentPropsWithoutRef } from 'react'
import styles from './TextInput.module.css'

type TextInputProps = ComponentPropsWithoutRef<'input'> & {
  label: string
  hideLabel?: boolean
}

export function TextInput({
  label,
  hideLabel = false,
  id,
  className = '',
  ...props
}: TextInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <div className={styles.field}>
      <label className={hideLabel ? 'visually-hidden' : styles.label} htmlFor={inputId}>
        {label}
      </label>
      <input {...props} id={inputId} className={`${styles.input} ${className}`} />
    </div>
  )
}
