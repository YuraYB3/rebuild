"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOnline } from "@/hooks/use-data";
import { supabase } from "@/lib/supabase";
import { useSync } from "@/lib/sync/store";

type Mode = "signin" | "signup" | "forgot";
const COPY: Record<Mode, { title: string; button: string }> = {
  signin: { title: "Sign in", button: "Sign in" },
  signup: { title: "Create your account", button: "Create account" },
  forgot: { title: "Reset your password", button: "Send the link" },
};

/** Supabase error codes in plain words. Unknown ones fall back to its own message. */
function explain(e: { code?: string; status?: number; message: string }) {
  switch (e.code) {
    case "invalid_credentials": return "The email or password doesn't match an account.";
    case "email_not_confirmed": return "Confirm your email first. The link is in your inbox.";
    case "user_already_exists": return "This email already has an account. Sign in instead.";
    case "signup_disabled": return "New accounts are switched off for this copy of RE:BUILD.";
    case "weak_password": return "Choose a longer password that is harder to guess.";
    case "same_password": return "That is already your password. Choose a new one.";
    case "over_email_send_rate_limit": return "Too many emails were sent. Wait an hour, then try again.";
  }
  if (e.status === 0 || /fetch|network/i.test(e.message)) return "Can't reach the server. Check your connection and try again.";
  return e.message;
}

export function AuthFrame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-5 py-12">
      <Link href="/" className="mb-10 flex items-center gap-2.5"><LogoMark /><Wordmark /></Link>
      <h1 className="mb-6 text-2xl font-semibold">{title}</h1>
      {children}
      <Link href="/" className="mt-10 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" />Back to the app</Link>
    </main>
  );
}

export function AuthPage() {
  const router = useRouter();
  const online = useOnline();
  const { user, phase } = useSync();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  if (phase === "unconfigured") return <AuthFrame title="Cloud sync isn't set up"><p className="text-muted-foreground">This copy of RE:BUILD keeps everything on this device. To sync, add the two Supabase values from the README and deploy again.</p></AuthFrame>;
  if (user) return <AuthFrame title="You're signed in"><p className="mb-5 text-muted-foreground">as {user.email}. Your data syncs on its own.</p><Button asChild><Link href="/">Open your dashboard</Link></Button></AuthFrame>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = supabase();
    if (!client) return;
    setBusy(true);
    setMessage(null);
    const origin = window.location.origin;
    try {
      if (mode === "forgot") {
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/reset` });
        setMessage(error ? { text: explain(error), error: true } : { text: "If this email has an account, a link is on its way. Open it in this browser." });
      } else if (mode === "signup") {
        const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/auth` } });
        if (error) setMessage({ text: explain(error), error: true });
        else if (data.session) router.push("/");
        else setMessage({ text: "Check your inbox and open the link to confirm your email. Then sign in here." });
      } else {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) setMessage({ text: explain(error), error: true });
        else router.push("/");
      }
    } finally {
      setBusy(false);
    }
  };
  const go = (m: Mode) => { setMode(m); setMessage(null); };
  return (
    <AuthFrame title={COPY[mode].title}>
      <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
        <div className="grid gap-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {mode !== "forgot" && (
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between"><Label htmlFor="password">Password</Label>{mode === "signin" && <button type="button" className="text-[13px] text-muted-foreground hover:text-foreground" onClick={() => go("forgot")}>Forgot it?</button>}</div>
            <Input id="password" type="password" required minLength={mode === "signup" ? 10 : undefined} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
            {mode === "signup" && <p className="text-[13px] text-muted-foreground">At least 10 characters.</p>}
          </div>
        )}
        {message && <p role={message.error ? "alert" : "status"} className={message.error ? "text-sm text-destructive" : "rounded-md border p-3 text-sm"}>{message.text}</p>}
        <Button type="submit" disabled={busy || !online}>{busy ? "One moment…" : COPY[mode].button}</Button>
        {!online && <p className="text-sm text-muted-foreground">You&apos;re offline. Signing in needs a connection. The app itself works without one.</p>}
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        {mode === "signin" ? <>New here? <button className="text-foreground underline decoration-input underline-offset-4" onClick={() => go("signup")}>Create an account</button></> : <button className="text-foreground underline decoration-input underline-offset-4" onClick={() => go("signin")}>Sign in instead</button>}
      </p>
      {mode === "signup" && <p className="mt-3 text-[13px] text-muted-foreground">What you already did on this device moves into the account.</p>}
    </AuthFrame>
  );
}

export function ResetPage() {
  const { user, phase } = useSync();
  const [password, setPassword] = useState("");
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ busy: true });
    const { error } = (await supabase()?.auth.updateUser({ password })) ?? {};
    setState(error ? { error: explain(error) } : { done: true });
  };
  if (state.done) return <AuthFrame title="Password changed"><Button asChild><Link href="/">Open your dashboard</Link></Button></AuthFrame>;
  if (!user)
    return (
      <AuthFrame title="Choose a new password">
        {phase === "loading" ? <p className="text-muted-foreground">Checking the link…</p> : <><p className="mb-5 text-muted-foreground">This link has expired, or was opened in a different browser than the one that asked for it.</p><Button asChild><Link href="/auth">Ask for a new link</Link></Button></>}
      </AuthFrame>
    );
  return (
    <AuthFrame title="Choose a new password">
      <form className="grid gap-4" onSubmit={(e) => void submit(e)}>
        <div className="grid gap-1.5"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" required minLength={10} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /><p className="text-[13px] text-muted-foreground">At least 10 characters.</p></div>
        {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
        <Button type="submit" disabled={state.busy}>Save password</Button>
      </form>
    </AuthFrame>
  );
}
