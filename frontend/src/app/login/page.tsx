
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.message || "Unable to sign in. Please try again.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to connect to the authentication service.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#eae8e1] p-4 sm:p-8">
      <div className="grid w-full max-w-[1050px] overflow-hidden border border-[#d8d5cb] bg-[#faf9f6] shadow-[0_24px_80px_rgba(35,40,34,0.09)] lg:min-h-[650px] lg:grid-cols-[0.95fr_1.05fr]">

        {/* Brand panel */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#222823] p-8 text-[#f3f0e8] sm:p-12">

          <div className="absolute -right-32 top-32 h-80 w-80 rounded-full border border-white/[0.07]" />
          <div className="absolute -right-20 top-44 h-56 w-56 rounded-full border border-white/[0.07]" />
          <div className="absolute -right-8 top-56 h-32 w-32 rounded-full border border-[#b86f4d]/30" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#b86f4d]">
              <Activity size={22} />
            </div>

            <div>
              <p className="text-sm font-semibold tracking-[0.12em]">
                OPSMIND
              </p>
              <p className="text-[9px] tracking-[0.2em] text-[#a7afa5]">
                OPERATIONS INTELLIGENCE
              </p>
            </div>
          </div>

          <div className="relative z-10 my-12 max-w-md">
            <div className="mb-6 flex items-center gap-2">
              <span className="h-px w-8 bg-[#b86f4d]" />
              <span className="text-[10px] tracking-[0.2em] text-[#d49a79]">
                YOUR OPERATIONS COMMAND CENTER
              </span>
            </div>

            <h1 className="text-4xl font-medium leading-[1.16] tracking-tight sm:text-5xl">
              Understand
              <br />
              what&apos;s happening.
              <br />
              <span className="text-[#d49a79]">
                Act with clarity.
              </span>
            </h1>

            <p className="mt-6 max-w-sm text-sm leading-7 text-[#b1b9ae]">
              Investigate incidents, understand system behaviour
              and bring your operational intelligence into one
              workspace.
            </p>

            <div className="mt-12 border-t border-white/10 pt-6">
              <div className="flex items-center gap-3">
                <ShieldCheck size={19} className="text-[#a8bba9]" />
                <div>
                  <p className="text-xs font-medium text-[#e9e9df]">
                    Secure workspace access
                  </p>
                  <p className="mt-1 text-[10px] text-[#9ba49a]">
                    Organization-scoped authentication
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-[10px] tracking-wide text-[#89948a]">
            OPSMIND AI · OPERATIONS INTELLIGENCE PLATFORM
          </p>
        </section>

        {/* Login form */}
        <section className="flex items-center justify-center px-7 py-12 sm:px-14 lg:px-16">
          <div className="w-full max-w-[370px]">

            <div className="mb-10">
              <p className="mb-3 text-[10px] font-semibold tracking-[0.18em] text-[#b86f4d]">
                SECURE ACCESS
              </p>

              <h2 className="text-3xl font-semibold tracking-tight text-[#292d27]">
                Welcome back
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#777b72]">
                Sign in to access your operations workspace.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">

              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-xs font-semibold text-[#41473f]"
                >
                  Email address
                </label>

                <div className="flex items-center gap-3 border border-[#dedbd2] bg-white px-4 transition-colors focus-within:border-[#b86f4d]">
                  <Mail size={17} className="shrink-0 text-[#92958b]" />

                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@company.com"
                    className="h-12 w-full bg-transparent text-sm text-[#292d27] outline-none placeholder:text-[#a5a59d]"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex justify-between">
                  <label
                    htmlFor="password"
                    className="text-xs font-semibold text-[#41473f]"
                  >
                    Password
                  </label>
                </div>

                <div className="flex items-center gap-3 border border-[#dedbd2] bg-white px-4 transition-colors focus-within:border-[#b86f4d]">
                  <LockKeyhole size={17} className="shrink-0 text-[#92958b]" />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className="h-12 w-full bg-transparent text-sm text-[#292d27] outline-none placeholder:text-[#a5a59d]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="text-[#92958b] hover:text-[#292d27]"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="border border-[#e5c6bf] bg-[#f8ece9] px-4 py-3 text-xs leading-5 text-[#a34f43]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-12 w-full items-center justify-center gap-3 bg-[#b86f4d] text-sm font-semibold text-white transition-colors hover:bg-[#a45d3d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in to OpsMind"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <div className="mt-9 border-t border-[#e4e1d9] pt-6">
              <div className="flex items-start gap-3">
                <ShieldCheck size={17} className="mt-0.5 text-[#647c69]" />

                <p className="text-[11px] leading-5 text-[#777b72]">
                  Your authentication is managed securely through
                  the OpsMind API. Your password is never stored
                  in browser storage.
                </p>
              </div>
            </div>

          </div>
        </section>
      </div>
    </main>
  );
}
