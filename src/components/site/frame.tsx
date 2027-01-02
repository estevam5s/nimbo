import type { ReactNode } from "react";

/** Moldura do modelo: calhas pontilhadas nas laterais, linhas tracejadas e quadradinhos nos cruzamentos. */
export function Frame({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative mx-auto max-w-[1440px] ${className}`}>
      <div aria-hidden className="dots pointer-events-none absolute inset-y-0 left-0 hidden w-[calc((100%-1312px)/2+24px)] min-w-[40px] xl:block" />
      <div aria-hidden className="dots pointer-events-none absolute inset-y-0 right-0 hidden w-[calc((100%-1312px)/2+24px)] min-w-[40px] xl:block" />
      <div className="relative mx-auto max-w-[1312px]">
        <div aria-hidden className="dash-y absolute inset-y-0 left-0 hidden xl:block" />
        <div aria-hidden className="dash-y absolute inset-y-0 right-0 hidden xl:block" />
        {children}
      </div>
    </div>
  );
}

/** Linha horizontal com quadradinhos nas pontas. */
export function Rule({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`} aria-hidden>
      <div className="dash-x" />
      <span className="corner -left-[5px] -top-[4px] hidden xl:block" />
      <span className="corner -right-[5px] -top-[4px] hidden xl:block" />
    </div>
  );
}
