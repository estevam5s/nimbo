"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { AccountDot } from "./ui";

/** Tenta cada endereço em ordem; quando um falha (inclusive antes da hidratação), passa ao próximo. */
function useChain(srcs: (string | null | undefined)[]) {
  const list = srcs.filter(Boolean) as string[];
  const key = list.join("|");
  const ref = useRef<HTMLImageElement>(null);
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [key]);
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) setI((x) => x + 1);
  }, [i, key]);
  return { ref, src: list[i] as string | undefined, next: () => setI((x) => x + 1), first: i === 0 };
}


/** Logo pequeno (projeto ou conta). Sem nenhuma imagem válida, mostra a inicial. */
export function LogoImage({ src, srcs, name, size = 40 }: { src?: string | null; srcs?: (string | null | undefined)[]; name: string; size?: number }) {
  const c = useChain(srcs ?? [src]);
  if (!c.src) return <span style={{ width: size, height: size }} className="grid shrink-0 place-items-center"><AccountDot name={name} /></span>;
  return (
    <img ref={c.ref} key={c.src} src={c.src} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" onError={c.next}
      className="shrink-0 rounded-md border border-line bg-white object-contain p-[2px]" style={{ width: size, height: size }} />
  );
}

