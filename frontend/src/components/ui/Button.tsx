import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const variantClass: Record<Variant, string> = {
  primary: 'ds-btn ds-btn--primary',
  secondary: 'ds-btn ds-btn--secondary',
  ghost: 'ds-btn ds-btn--ghost',
  danger: 'ds-btn ds-btn--danger',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
  /** Icon before label */
  leading?: ReactNode;
}

export function Button({ variant = 'secondary', className = '', leading, children, type = 'button', ...rest }: Props) {
  return (
    <button type={type} className={`${variantClass[variant]} ${className}`.trim()} {...rest}>
      {leading ? <span className="ds-btn__leading">{leading}</span> : null}
      {children}
    </button>
  );
}
