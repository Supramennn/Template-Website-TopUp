import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="border-b border-line">
      <div className="container-page py-12 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-neon">
          {eyebrow}
        </p>
        <h1 className="mt-3 max-w-3xl text-3xl sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm text-muted sm:text-base">
          {description}
        </p>
      </div>
    </header>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="max-w-3xl space-y-6 text-sm leading-7 text-muted [&_a]:text-neon [&_a:hover]:underline [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">
        {children}
      </div>
    </div>
  );
}
