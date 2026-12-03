import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx } from '@/lib/cx';

interface FieldOwnProps {
  /** Required: the control's id, also used to focus the field on errors. */
  id: string;
  label: string;
  /** Short guidance under the label. */
  hint?: ReactNode;
  /** Validation message. Sets aria-invalid and is announced with the field. */
  error?: string;
  /** Marks the field as optional in the label (fields are required by default). */
  optional?: boolean;
  className?: string;
}

type InputFieldProps = FieldOwnProps &
  Omit<ComponentPropsWithRef<'input'>, keyof FieldOwnProps> & { multiline?: false };
type TextareaFieldProps = FieldOwnProps &
  Omit<ComponentPropsWithRef<'textarea'>, keyof FieldOwnProps> & { multiline: true };

export type TextFieldProps = InputFieldProps | TextareaFieldProps;

const controlBase =
  'mt-2 block w-full rounded-sharp border bg-hull px-4 text-body text-ivory ' +
  'transition-[border-color] duration-(--duration-interaction) ease-standard ' +
  'hover:border-ivory/30 focus-visible:border-solar focus-visible:outline-offset-0';

/**
 * Labelled text input or textarea. Label, hint and error are wired with
 * htmlFor / aria-describedby, and an error sets aria-invalid, so assistive
 * technology announces them together with the field.
 */
export function TextField(props: TextFieldProps) {
  const { id, label, hint, error, optional = false, className } = props;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const a11y = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
  };
  const controlClass = cx(controlBase, error ? 'border-danger' : 'border-line-strong');

  let control: ReactNode;
  if (props.multiline) {
    const { id: _id, label: _label, hint: _hint, error: _error, optional: _optional, className: _className, multiline: _multiline, ...rest } = props;
    control = <textarea {...rest} {...a11y} className={cx(controlClass, 'min-h-32 resize-y py-3')} />;
  } else {
    const { id: _id, label: _label, hint: _hint, error: _error, optional: _optional, className: _className, multiline: _multiline, ...rest } = props;
    control = <input {...rest} {...a11y} className={cx(controlClass, 'h-12')} />;
  }

  return (
    <div className={className}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-4 text-small text-ivory">
        {label}
        {optional && (
          <span className="font-mono text-micro tracking-eyebrow text-titanium uppercase">Optional</span>
        )}
      </label>
      {hint && (
        <p id={hintId} className="mt-1 text-small text-titanium">
          {hint}
        </p>
      )}
      {control}
      {error && (
        <p id={errorId} className="mt-2 text-small text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
