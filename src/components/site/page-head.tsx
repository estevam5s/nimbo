import { Rule } from "./frame";

export function PageHead({ eyebrow, title, rest }: { eyebrow: string; title: string; rest: string }) {
  return (
    <>
      <section className="px-5 pb-16 pt-36 sm:pt-44 lg:px-16">
        <p className="eyebrow text-ember">{eyebrow}</p>
        <h1 className="mt-5 max-w-[960px] text-[38px] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[56px]">
          {title} <span className="hot">{rest}</span>
        </h1>
      </section>
      <Rule />
    </>
  );
}

export function Block({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <>
      <section id={id} className="grid scroll-mt-20 gap-6 px-5 py-14 lg:grid-cols-[360px_minmax(0,1fr)] lg:px-16 [&>*]:min-w-0">
        <h2 className="text-[26px] font-medium leading-[1.2] tracking-[-0.02em] text-cream">{title}</h2>
        <div className="space-y-4 text-[16.5px] leading-8 text-ash [&_b]:font-medium [&_b]:text-cream [&_code]:rounded [&_code]:bg-night-3 [&_code]:px-1.5 [&_code]:font-mono [&_code]:text-[14px] [&_code]:text-cream [&_code]:break-all">{children}</div>
      </section>
      <Rule />
    </>
  );
}
