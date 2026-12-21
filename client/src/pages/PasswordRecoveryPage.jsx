import { useState } from "react";

const inputClassName =
  "min-h-[52px] w-full rounded-lg border border-[#303a3e] bg-composer px-3 text-sm text-ink outline-none placeholder:text-[#6f817a] focus-visible:border-[#55d188] focus-visible:shadow-[0_0_0_3px_rgb(85_209_136_/_15%)] aria-[invalid=true]:border-[#f27a7a]";
const buttonClassName =
  "min-h-[52px] w-full cursor-pointer rounded-lg border-0 bg-[#288653] px-6 py-3 text-sm font-semibold text-[#f4fff7] transition-colors hover:enabled:bg-[#31a262] focus-visible:outline-3 focus-visible:outline-[#48c97b] focus-visible:outline-offset-3 disabled:cursor-wait disabled:opacity-70";

export default function PasswordRecoveryPage({ mode, token, switchMode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isReset = mode === "reset-password";
  const isComplete = mode === "password-reset-complete";

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setMessage("");
    setFieldErrors({});

    try {
      const response = await fetch(
        `/api/auth/password-reset/${isReset ? "confirm" : "request"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isReset
              ? { token, password, confirmPassword }
              : { email: email.trim() },
          ),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        setFieldErrors(result.error?.fields ?? {});
        setError(
          result.error?.fields
            ? ""
            : result.error?.message ?? "Could not complete the request.",
        );
        return;
      }

      if (isReset) {
        setPassword("");
        setConfirmPassword("");
        switchMode("password-reset-complete");
      } else {
        setMessage(result.message);
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const title = isComplete
    ? "Password updated"
    : isReset
      ? "Choose a new password"
      : "Reset your password";

  return (
    <main className="grid min-h-[100dvh] grid-cols-1 bg-page text-ink min-[761px]:grid-cols-2">
      <section
        className="relative flex min-w-0 flex-col overflow-hidden bg-surface px-6 pt-6 pb-2 max-[760px]:hidden min-[761px]:px-[clamp(32px,4.45vw,64px)] min-[761px]:py-12"
        aria-label="About EthioDev"
      >
        <div className="mt-11 w-full min-[761px]:mt-[clamp(100px,15.2vh,146px)] min-[761px]:w-[min(100%,592px)]">
          <h1 className="m-0 text-[clamp(36px,9vw,48px)] font-semibold leading-[1.09] tracking-[-1.8px] min-[761px]:text-[clamp(42px,4.2vw,60px)] min-[761px]:tracking-[-2.8px]">
            Find a project.
            <br />
            <span className="text-[#55d188]">Build it together.</span>
          </h1>
          <p className="mt-3 max-w-[520px] text-sm leading-[1.6] text-[#9ca9a5] min-[761px]:mt-5 min-[761px]:max-w-[470px] min-[761px]:text-lg">
            Discover collaboration opportunities and meet developers across Ethiopia.
          </p>
        </div>
      </section>

      <section className="flex min-h-[100dvh] min-w-0 flex-col justify-center border-l border-[#293330] bg-page px-6 py-12 max-[760px]:border-0 max-[420px]:px-5">
        <div className="mx-auto w-full max-w-[400px]">
          <h2 className="mb-3 text-center text-[25px] font-semibold tracking-[-0.9px] min-[761px]:text-[32px]">
            {title}
          </h2>
          {isComplete ? (
            <div className="grid gap-5 text-center">
              <p className="m-0 text-sm leading-relaxed text-[#aeb9b6]">
                Your password was changed and other sessions were signed out. Sign in with your new password.
              </p>
              <button className={buttonClassName} type="button" onClick={() => switchMode("login")}>
                Go to sign in
              </button>
            </div>
          ) : (
            <>
              <p className="mb-6 text-center text-sm leading-relaxed text-[#aeb9b6]">
                {isReset
                  ? "Choose a new password for your account."
                  : "Enter the email address on your account and we’ll send a reset link if it can sign in with a password."}
              </p>
              <form className="grid gap-4" onSubmit={handleSubmit} noValidate>
                {isReset ? (
                  <>
                    <div className="grid gap-2">
                      <label className="text-sm font-medium" htmlFor="reset-password">New password</label>
                      <input
                        className={inputClassName}
                        id="reset-password"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={128}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={fieldErrors.password ? "reset-password-error" : undefined}
                      />
                      {fieldErrors.password && <span className="text-[13px] text-[#ffaaaa]" id="reset-password-error" role="alert">{fieldErrors.password}</span>}
                    </div>
                    <div className="grid gap-2">
                      <label className="text-sm font-medium" htmlFor="confirm-reset-password">Confirm new password</label>
                      <input
                        className={inputClassName}
                        id="confirm-reset-password"
                        type="password"
                        autoComplete="new-password"
                        maxLength={128}
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        required
                        aria-invalid={Boolean(fieldErrors.confirmPassword)}
                        aria-describedby={fieldErrors.confirmPassword ? "confirm-reset-password-error" : undefined}
                      />
                      {fieldErrors.confirmPassword && <span className="text-[13px] text-[#ffaaaa]" id="confirm-reset-password-error" role="alert">{fieldErrors.confirmPassword}</span>}
                    </div>
                  </>
                ) : (
                  <div className="grid gap-2">
                    <label className="text-sm font-medium" htmlFor="reset-email">Email</label>
                    <input
                      className={inputClassName}
                      id="reset-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? "reset-email-error" : undefined}
                    />
                    {fieldErrors.email && <span className="text-[13px] text-[#ffaaaa]" id="reset-email-error" role="alert">{fieldErrors.email}</span>}
                  </div>
                )}
                {error && <p className="m-0 text-[13px] text-[#ffaaaa]" role="alert">{error}</p>}
                {message && <p className="m-0 text-[13px] text-[#9ca9a5]" role="status">{message}</p>}
                <button className={buttonClassName} type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Please wait…" : isReset ? "Update password" : "Send reset link"}
                </button>
              </form>
            </>
          )}
          {!isComplete && (
            <p className="mt-6 mb-0 text-center text-sm text-[#9ca9a5]">
              Remembered it?{" "}
              <button
                className="cursor-pointer border-0 bg-transparent p-0 font-medium text-[#55d188] hover:text-[#58ce87] focus-visible:outline-2 focus-visible:outline-[#48c97b] focus-visible:outline-offset-3"
                type="button"
                onClick={() => switchMode("login")}
              >
                Sign in
              </button>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
