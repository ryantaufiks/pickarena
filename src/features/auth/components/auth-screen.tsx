import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Photo } from "@/components/brand/photo";
import { PHOTOS } from "@/lib/photos";
import { AuthForm } from "./auth-form";

export function AuthScreen({ mode, next }: { mode: "login" | "register"; next: string }) {
  const isLogin = mode === "login";
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <div className="relative isolate flex min-h-56 flex-col justify-end overflow-hidden bg-ink p-6 text-white sm:p-10 lg:p-14">
        <Photo src={isLogin ? PHOTOS.powerShot : PHOTOS.indoorPlayer} width={1200} height={1400} priority className="-z-10 opacity-60" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <p className="eyebrow text-brand">{isLogin ? "Welcome back" : "Join the club"}</p>
        <h1 className="display mt-3 text-6xl lg:text-8xl">
          {isLogin ? <>Ready to <span className="text-brand">rally?</span></> : <>Your court <span className="text-brand">awaits.</span></>}
        </h1>
        <p className="mt-4 hidden max-w-sm text-white/70 lg:block">
          One account for every PickleHub venue in Singapore. Book in seconds, pay with PayNow or card.
        </p>
      </div>
      <div className="flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 hidden lg:inline-flex"><Logo /></Link>
          <h2 className="display text-5xl">{isLogin ? "Sign in" : "Create account"}</h2>
          <p className="mb-8 mt-2 text-muted-foreground">
            {isLogin ? "Good to see you again." : "Free forever. No membership fees."}
          </p>
          <AuthForm mode={mode} next={next} />
        </div>
      </div>
    </div>
  );
}
