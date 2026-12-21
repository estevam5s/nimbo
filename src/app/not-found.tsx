import Link from "next/link";
import { NimboLogo } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="site grid min-h-screen place-items-center px-5">
      <div className="text-center">
        <NimboLogo dark className="mx-auto h-8 w-auto" />
        <h1 className="mt-10 text-[38px] font-medium tracking-[-0.03em]">Essa página <span className="hot">não existe</span>.</h1>
        <p className="mt-2 text-ash">O endereço pode ter mudado ou a conta foi removida.</p>
        <Link href="/" className="pill pill-hot mt-8">Voltar ao início</Link>
      </div>
    </main>
  );
}
