import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type ButtonHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Loader2,
  RotateCcw,
  X,
} from 'lucide-react';
import type { Page } from '../../types';
import { labels } from '../../utils/format';

export function Button({
  children,
  variant = 'primary',
  busy,
  disabled,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  busy?: boolean;
}) {
  return (
    <button
      className={`button button-${variant} ${className}`}
      disabled={busy || disabled}
      {...props}
    >
      {busy && <Loader2 size={16} className="spin" />}
      {children}
    </button>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span className={`badge badge-${value.toLowerCase()}`}>
      <span />
      {labels[value] || value}
    </span>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="subtitle">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string;
  children: ReactNode;
  hint?: string;
}) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const bindControl = (node: ReactNode): ReactNode => {
    if (
      !isValidElement<{
        children?: ReactNode;
        id?: string;
        'aria-describedby'?: string;
        'aria-invalid'?: boolean;
      }>(node)
    )
      return node;
    if (typeof node.type === 'string' && ['input', 'select', 'textarea'].includes(node.type))
      return cloneElement(node, {
        id,
        'aria-describedby': error || hint ? descriptionId : undefined,
        'aria-invalid': !!error,
      });
    return node.props.children
      ? cloneElement(node, { children: Children.map(node.props.children, bindControl) })
      : node;
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {Children.map(children, bindControl)}
      {error ? (
        <p className="field-error" id={descriptionId} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint" id={descriptionId}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
export function InlineError({ message }: { message?: string }) {
  return message ? (
    <div className="inline-error" role="alert">
      <AlertCircle size={18} />
      <span>{message}</span>
    </div>
  ) : null;
}
export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="state-block" role="alert">
      <span className="state-icon error-icon">
        <AlertCircle />
      </span>
      <h3>La connexion a besoin d’attention</h3>
      <p>{message}</p>
      <Button variant="secondary" onClick={retry}>
        <RotateCcw size={16} />
        Réessayer
      </Button>
    </div>
  );
}
export function EmptyState({
  title = 'Tout commence par une première entrée',
  description = 'Les données apparaîtront ici dès leur ajout.',
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="state-block">
      <span className="state-icon">
        <Inbox size={26} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Skeleton({ cards = false }: { cards?: boolean }) {
  return (
    <div
      aria-label="Chargement en cours"
      aria-busy="true"
      className={cards ? 'room-grid' : 'skeleton-list'}
    >
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`skeleton ${cards ? 'skeleton-card' : ''}`} />
      ))}
    </div>
  );
}
export function Pagination<T>({
  data,
  onChange,
}: {
  data: Page<T>;
  onChange: (page: number) => void;
}) {
  if (!data.totalElements) return null;
  return (
    <div className="pagination">
      <p>
        <strong>
          {data.page * data.size + 1}–{Math.min((data.page + 1) * data.size, data.totalElements)}
        </strong>{' '}
        sur {data.totalElements} résultats
      </p>
      <div>
        <Button
          variant="secondary"
          aria-label="Page précédente"
          disabled={data.page === 0}
          onClick={() => onChange(data.page - 1)}
        >
          <ChevronLeft size={16} />
        </Button>
        <span>
          Page {data.page + 1} / {data.totalPages}
        </span>
        <Button
          variant="secondary"
          aria-label="Page suivante"
          disabled={data.page + 1 >= data.totalPages}
          onClick={() => onChange(data.page + 1)}
        >
          <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}
export function Modal({
  title,
  description,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const heading = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const target = ref.current;
    target?.querySelector<HTMLElement>('input,select,button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key !== 'Tab') return;
      const elements = Array.from(
        target?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]',
        ) || [],
      );
      const first = elements[0],
        last = elements[elements.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, []);
  return createPortal(
    <AnimatePresence>
      <motion.div
        className="modal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby={heading}
          className={`modal ${wide ? 'modal-wide' : ''}`}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <header className="modal-header">
            <div>
              <p className="eyebrow">Palais d’Ambre · VOTRE ÉTABLISSEMENT</p>
              <h2 id={heading}>{title}</h2>
              {description && <p>{description}</p>}
            </div>
            <button className="icon-button" aria-label="Fermer" onClick={onClose}>
              <X size={20} />
            </button>
          </header>
          {children}
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  );
}
export function Confirm({
  title,
  description,
  action,
  onClose,
  onConfirm,
  busy,
  error,
}: {
  title: string;
  description: string;
  action: string;
  onClose: () => void;
  onConfirm: () => void;
  busy: boolean;
  error?: string;
}) {
  return (
    <Modal
      title={title}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="modal-body">
        <div className="confirm-icon">
          <AlertCircle size={28} />
        </div>
        <p className="confirm-copy">{description}</p>
        <InlineError message={error} />
      </div>
      <footer className="modal-footer">
        <Button variant="secondary" disabled={busy} onClick={onClose}>
          Conserver
        </Button>
        <Button variant="danger" busy={busy} onClick={onConfirm}>
          {action}
        </Button>
      </footer>
    </Modal>
  );
}
export function Metric({
  label,
  value,
  icon,
  note,
  index = 0,
}: {
  label: string;
  value: string | number;
  icon: ReactNode;
  note?: string;
  index?: number;
}) {
  return (
    <motion.div
      className="metric"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">{icon}</span>
      </div>
      <motion.strong key={value} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {typeof value === 'number' ? value.toLocaleString('fr-FR') : value}
      </motion.strong>
      {note && (
        <p>
          <span className="metric-dot" />
          {note}
        </p>
      )}
    </motion.div>
  );
}
export function TextLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className="text-link" onClick={onClick}>
      {children}
      <ArrowRight size={15} />
    </button>
  );
}
export { ArrowLeft, ArrowRight, Check };
