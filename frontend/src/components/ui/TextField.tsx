import type { InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  id?: string;
}

export function TextField({ label, id, className = '', ...rest }: Props) {
  const fieldId = id ?? rest.name ?? undefined;
  return (
    <div className="ds-field">
      {label ? (
        <label htmlFor={fieldId} className="ds-field__label">
          {label}
        </label>
      ) : null}
      <input id={fieldId} className={`ds-input ${className}`.trim()} {...rest} />
    </div>
  );
}
