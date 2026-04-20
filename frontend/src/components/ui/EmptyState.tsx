import type { ReactNode } from 'react';

interface Props {
  icon?: ReactNode;
  title: string;
  body: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ icon, title, body, action }: Props) {
  return (
    <div className="ds-empty">
      {icon ? <div className="ds-empty__icon" aria-hidden>{icon}</div> : null}
      <h2 className="ds-empty__title">{title}</h2>
      <p className="ds-empty__body">{body}</p>
      {action ? <div className="ds-empty__action">{action}</div> : null}
    </div>
  );
}
