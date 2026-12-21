"use client";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { loginAction } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label !text-cream" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input border-cream/15 bg-night py-2.5 text-cream" />
      </div>
      <div>
        <label className="label !text-cream" htmlFor="password">Senha</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className="input border-cream/15 bg-night py-2.5 pr-10 text-cream" />
          <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 grid w-10 place-items-center text-ash" aria-label={show ? "Esconder senha" : "Mostrar senha"}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      {state?.error && <p role="alert" className="rounded-md bg-bad-bg px-3 py-2 text-[14px] text-bad">{state.error}</p>}
      <button disabled={pending} className="pill pill-hot w-full justify-center">
        {pending && <Loader2 className="size-4 animate-spin" />} Entrar
      </button>
    </form>
  );
}
