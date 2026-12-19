import { useId, type HTMLAttributes, type ReactNode, type Ref } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  title: string;
  /** `article` for a self-contained item (a task), `section` for a panel block. */
  as?: 'section' | 'article';
  headingLevel?: 2 | 3;
  /** Lets callers move focus to the title after an action changes the card. */
  titleRef?: Ref<HTMLHeadingElement>;
  /** Shown on the title row, e.g. a status badge or a button. */
  action?: ReactNode;
}

/** Figma "Web · Painel": superfície branca, raio 20, borda 1px, respiro de 24px. */
export function Card({
  title,
  as: Element = 'section',
  headingLevel = 2,
  titleRef,
  action,
  className = '',
  children,
  ...props
}: CardProps) {
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;

  return (
    <Element
      aria-labelledby={headingId}
      className={`flex flex-col gap-4 rounded-[20px] border-[length:var(--border-width)] border-border bg-surface p-6 ${className}`}
      {...props}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading
          id={headingId}
          ref={titleRef}
          tabIndex={-1}
          className="font-display text-xl font-bold leading-7 text-ink"
        >
          {title}
        </Heading>
        {action}
      </div>
      {children}
    </Element>
  );
}
