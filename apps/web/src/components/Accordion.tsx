import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

export interface AccordionItem {
  /** Stable id, unique within the accordion. */
  id: string;
  title: string;
  content: ReactNode;
}

export interface AccordionProps {
  items: AccordionItem[];
  /** Level of each item's heading. Keep it one below the section heading. */
  headingLevel?: 'h3' | 'h4';
  className?: string;
}

/**
 * WAI-ARIA accordion: each header is a button with aria-expanded/aria-controls.
 * Items open independently. ArrowUp/ArrowDown/Home/End move between headers.
 * Closed panels are `inert`, so their content can't be focused or read, while
 * the height still animates (grid-rows 0fr → 1fr; instant under reduced motion).
 */
export function Accordion({ items, headingLevel: Heading = 'h3', className }: AccordionProps) {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(() => new Set());
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();

  function toggle(id: string) {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = items.length - 1;
    const target =
      event.key === 'ArrowDown' ? (index === last ? 0 : index + 1)
      : event.key === 'ArrowUp' ? (index === 0 ? last : index - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null;

    if (target === null) return;
    event.preventDefault();
    buttonRefs.current[target]?.focus();
  }

  return (
    <div className={cx('border-t border-line', className)}>
      {items.map((item, index) => {
        const open = openIds.has(item.id);
        const buttonId = `${baseId}-button-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div key={item.id} className="border-b border-line">
            <Heading>
              <button
                ref={(element) => {
                  buttonRefs.current[index] = element;
                }}
                id={buttonId}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className="group/accordion flex min-h-11 w-full items-start justify-between gap-6 py-6 text-left text-body-lg text-ivory transition-colors duration-(--duration-interaction) ease-standard hover:text-solar-bright"
              >
                <span className="text-pretty">{item.title}</span>
                <span aria-hidden="true" className="relative mt-[0.6em] size-3 shrink-0">
                  <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
                  <span
                    className={cx(
                      'absolute inset-y-0 left-1/2 w-px bg-current transition-transform duration-(--duration-ui) ease-out-quint',
                      open && 'rotate-90',
                    )}
                  />
                </span>
              </button>
            </Heading>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              inert={!open}
              className={cx(
                'grid transition-[grid-template-rows] duration-(--duration-ui) ease-out-quint',
                open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
              )}
            >
              <div className="overflow-hidden">
                <div className="max-w-copy pr-10 pb-8 text-body text-titanium">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
