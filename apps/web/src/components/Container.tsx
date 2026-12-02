import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/cx';

export type ContainerSize = 'default' | 'wide' | 'prose';

type ContainerElement = 'div' | 'section' | 'header' | 'footer' | 'nav' | 'main' | 'article';

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  as?: ContainerElement;
  size?: ContainerSize;
  children: ReactNode;
}

const widths: Record<ContainerSize, string> = {
  default: 'max-w-site',
  wide: 'max-w-wide',
  prose: 'max-w-copy',
};

/** Centred layout column with fluid side gutters (--spacing-gutter). */
export function Container({
  as: Element = 'div',
  size = 'default',
  className,
  children,
  ...rest
}: ContainerProps) {
  return (
    <Element {...rest} className={cx('mx-auto w-full px-gutter', widths[size], className)}>
      {children}
    </Element>
  );
}
