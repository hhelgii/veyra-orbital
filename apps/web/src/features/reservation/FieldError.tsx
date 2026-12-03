import { cx } from '@/lib/cx';

/** Error text for a radio group (text fields render their own via TextField). */
export function FieldError({ id, message, className }: { id: string; message?: string; className?: string }) {
  if (!message) return null;
  return (
    <p id={id} className={cx('text-small text-danger', className)}>
      {message}
    </p>
  );
}
