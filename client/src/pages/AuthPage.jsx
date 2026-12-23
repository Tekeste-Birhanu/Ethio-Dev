import { useEffect, useRef, useState } from "react";
import PasswordRecoveryPage from "./PasswordRecoveryPage.jsx";
import {
  clearPendingRegistration,
  readPendingRegistration,
  savePendingRegistration,
} from "../pending-registration.js";

export default function AuthPage(props) {
  const {
    mode,
    heroOpportunity,
    handleAppNavigation,
    setMessage,
    handleSubmit,
    handleVerifyRegistration,
    handleResendRegistrationCode,
    registrationFields,
    registration,
    setRegistration,
    handleRegistrationChange,
    fieldErrors,
    credentials,
    handleCredentialsChange,
    isSubmitting,
    message,
    switchMode,
    resetToken,
  } = props;
  const [initialPendingRegistration] = useState(readPendingRegistration);
  const [showPassword, setShowPassword] = useState(false);
  const [isVerificationPending, setIsVerificationPending] = useState(
    mode === "register" && Boolean(initialPendingRegistration),
  );
  const [signupErrors, setSignupErrors] = useState({});
  const [verificationCode, setVerificationCode] = useState("");
  const [resendAvailableAt, setResendAvailableAt] = useState(
    initialPendingRegistration?.resendAvailableAt ?? 0,
  );
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const resendSeconds = Math.max(
    0,
    Math.ceil((resendAvailableAt - currentTime) / 1000),
  );
  const isCodeSentMessage =
    message?.startsWith("Verification code sent") ||
    message?.startsWith("A new verification code");
  const verificationSubmissionInFlight = useRef(false);

  const isRegistration = mode === "register";
  useEffect(() => {
    if (!isVerificationPending || !resendAvailableAt) {
      return undefined;
    }
    const timer = window.setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isVerificationPending, resendAvailableAt]);

  useEffect(() => {
    if (!isVerificationPending || !isCodeSentMessage) return undefined;
    const timer = window.setTimeout(() => setMessage(""), 4500);
    return () => window.clearTimeout(timer);
  }, [isCodeSentMessage, isVerificationPending, setMessage]);

  if (["forgot-password", "reset-password", "password-reset-complete"].includes(mode)) {
    return (
      <PasswordRecoveryPage
        mode={mode}
        token={resetToken}
        switchMode={switchMode}
      />
    );
  }
  const passwordValue = isRegistration
    ? registration.password
    : credentials.password;
  const passwordChange = isRegistration
    ? handleRegistrationChange
    : handleCredentialsChange;
  const passwordError = fieldErrors.password || signupErrors.password;

  function returnToDiscover() {
    handleAppNavigation("discover");
    setMessage("");
  }

  function changeMode(nextMode) {
    clearPendingRegistration();
    setShowPassword(false);
    setSignupErrors({});
    setVerificationCode("");
    setIsVerificationPending(false);
    setResendAvailableAt(0);
    switchMode(nextMode);
  }

  async function submitVerificationCode(code) {
    if (verificationSubmissionInFlight.current || isSubmitting) return;
    verificationSubmissionInFlight.current = true;
    try {
      const verified = await handleVerifyRegistration(code);
      if (verified) {
        clearPendingRegistration();
        setIsVerificationPending(false);
      }
    } finally {
      verificationSubmissionInFlight.current = false;
    }
  }

  function handleAccountDetailsChange(event) {
    const { name } = event.target;
    handleRegistrationChange(event);
    setSignupErrors((current) => ({ ...current, [name]: undefined }));
  }

  function validateRegistration() {
    const errors = {};
    const name = registration.name.trim();
    const username = registration.username.trim();
    const email = registration.email.trim();
    const passwordLength = Array.from(registration.password).length;

    if (!name || name.length > 100) {
      errors.name = "Enter a name up to 100 characters.";
    }
    if (!/^[a-z0-9_]{4,20}$/i.test(username)) {
      errors.username = "Use 4-20 letters, numbers, or underscores.";
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Enter a valid email address.";
    }
    if (passwordLength < 8 || passwordLength > 128) {
      errors.password = "Password must be between 8 and 128 characters.";
    }
    setSignupErrors(errors);
    setMessage("");
    return Object.keys(errors).length === 0;
  }

  async function handleSignupSubmit(event) {
    event.preventDefault();
    if (isVerificationPending) {
      if (!/^\d{6}$/.test(verificationCode)) return;
      await submitVerificationCode(verificationCode);
      return;
    }
    if (!validateRegistration()) return;

    const codeWasSent = await handleSubmit(event);
    if (codeWasSent) {
      const seconds = codeWasSent.resendAfterSeconds ?? 60;
      const nextResendAvailableAt = Date.now() + seconds * 1000;
      savePendingRegistration(registration.email, seconds);
      setIsVerificationPending(true);
      setCurrentTime(Date.now());
      setResendAvailableAt(nextResendAvailableAt);
    }
  }

  async function handleLoginSubmit(event) {
    const result = await handleSubmit(event);
    if (!result?.pendingVerification && !result?.registrationExpired) return;

    setRegistration({ name: "", username: "", email: result.email, password: "" });
    setVerificationCode("");
    if (result.pendingVerification) {
      const seconds = result.retryAfterSeconds ?? 0;
      savePendingRegistration(result.email, seconds);
      setIsVerificationPending(true);
      setCurrentTime(Date.now());
      setResendAvailableAt(Date.now() + seconds * 1000);
    } else {
      clearPendingRegistration();
      setIsVerificationPending(false);
      setResendAvailableAt(0);
    }
    switchMode("register");
    setMessage(result.message);
  }

  return (
    <main className="grid min-h-[100dvh] grid-cols-1 bg-page text-ink min-[761px]:h-[100dvh] min-[761px]:min-h-0 min-[761px]:grid-cols-2 min-[761px]:overflow-hidden">
      <section
        className="relative flex min-w-0 flex-col bg-surface px-6 py-8 max-[760px]:hidden min-[761px]:h-full min-[761px]:min-h-0 min-[761px]:px-[clamp(32px,4.45vw,64px)] min-[761px]:py-12"
        aria-label="About EthioDev"
      >
        <div className="text-2xl font-semibold leading-none tracking-normal text-ink">
          Ethio<span className="text-[#55d188]">Dev</span>
        </div>
        <div className="my-auto grid w-full gap-8 py-12 min-[761px]:w-[min(100%,_592px)]">
          <div>
            <h1 className="m-0 text-4xl min-[761px]:text-5xl font-medium leading-tight tracking-normal">
              Find a collaborator.
              <br />
              <span className="text-[#55d188]">Build it together.</span>
            </h1>
            <p className="mt-5 mb-0 max-w-[470px] text-lg leading-relaxed text-[#aab7b2]">
              Discover opportunities and meet developers across Ethiopia.
            </p>
          </div>
          {heroOpportunity?.owner?.name && heroOpportunity.description && (
            <article
              className="w-full max-w-[520px] rounded-2xl border border-[#293330] bg-[#141a16] p-5"
              aria-label="Example of an open collaboration opportunity"
            >
              <header className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-[#1c5937] text-sm font-semibold text-[#e4f4e9]"
                    aria-hidden="true"
                  >
                    {heroOpportunity.owner.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-medium text-ink">
                      {heroOpportunity.owner.name}
                    </p>
                    <p className="m-0 truncate text-xs text-[#91a2a5]">
                      @{heroOpportunity.owner.username}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 pt-1 text-xs text-[#aab7b2]">
                  Open opportunity
                </span>
              </header>
              <p className="mb-0 mt-4 line-clamp-3 text-sm leading-6 text-[#d9e1e2]">
                {heroOpportunity.description}
              </p>
              {heroOpportunity.skillsSought?.length > 0 && (
                <ul className="mt-4 flex list-none flex-wrap gap-2 p-0" aria-label="Skills sought">
                  {heroOpportunity.skillsSought.slice(0, 3).map((skill) => (
                    <li
                      className="rounded-md border border-[#303a3e] px-2 py-1 text-xs text-[#aab7b2]"
                      key={skill}
                    >
                      {skill}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          )}
        </div>
      </section>

      <section
        className="relative flex min-w-0 flex-col items-center justify-start bg-page px-6 pt-[88px] pb-6 max-[760px]:min-h-[100dvh] min-[761px]:h-full min-[761px]:min-h-0 min-[761px]:justify-center min-[761px]:overflow-hidden min-[761px]:border-l min-[761px]:border-[#293330] min-[761px]:px-10 min-[761px]:pt-14 min-[761px]:pb-6 [@media(min-width:761px)_and_(max-height:700px)]:overflow-y-auto max-[420px]:px-5"
        aria-labelledby="auth-heading"
      >
        <button
          className="absolute top-[22px] right-[22px] grid size-10 cursor-pointer place-items-center rounded-lg border border-[#303a3e] bg-composer text-ink transition-colors duration-[120ms] hover:border-[#59696c] hover:bg-[#222d31] focus-visible:outline-3 focus-visible:outline-[#48c97b] focus-visible:outline-offset-3 min-[761px]:top-8 min-[761px]:right-6 min-[761px]:size-12 min-[761px]:rounded-xl"
          type="button"
          aria-label="Close and return to Discover"
          onClick={returnToDiscover}
        >
          <svg
            aria-hidden="true"
            className="size-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>

        <div className="my-auto w-full max-w-[400px]">
          <header className="mb-7 min-[761px]:mb-5">
            <h2
              className="m-0 text-2xl text-center font-semibold leading-tight tracking-normal text-ink min-[761px]:text-3xl"
              id="auth-heading"
            >
              {isRegistration && isVerificationPending
                ? "Verify your email"
                : isRegistration
                  ? "Join EthioDev"
                  : "Sign in to EthioDev"}
            </h2>
          </header>

          <div className="grid gap-5 min-[761px]:gap-4">
            {(!isRegistration || !isVerificationPending) && (
              <>
                <a
                  className="flex min-h-11 items-center justify-center gap-3 rounded-lg border border-[#303a3e] bg-composer text-sm font-medium text-ink no-underline transition-[border-color,background] duration-[120ms] hover:border-[#59696c] hover:bg-[#1d2527] focus-visible:outline-3 focus-visible:outline-[#48c97b] focus-visible:outline-offset-3"
                  href="/api/auth/google"
                >
                  <img className="block size-[18px]" src="/assets/google-mark.png" alt="" />
                  <span>Continue with Google</span>
                </a>

                <div
                  className="flex items-center gap-3 whitespace-nowrap text-xs text-[#6f817a] before:h-px before:flex-1 before:bg-[#293330] before:content-[''] after:h-px after:flex-1 after:bg-[#293330] after:content-[''] max-[420px]:gap-2 max-[420px]:text-xs"
                  aria-hidden="true"
                >
                  <span>{isRegistration ? "or sign up with email" : "or sign in with email"}</span>
                </div>
              </>
            )}

            <form
              className="grid gap-[18px] min-[761px]:gap-3"
              onSubmit={
                isRegistration ? handleSignupSubmit : handleLoginSubmit
              }
              noValidate
            >
              {isRegistration && isVerificationPending ? (
                <div className="grid min-w-0 gap-2.5">
                  <div className="grid gap-1 text-center" id="verification-instructions">
                    <p className="m-0 text-sm leading-relaxed text-muted">
                      Enter the six-digit code we sent to{" "}
                      <strong className="font-semibold text-ink">
                        {registration.email}
                      </strong>
                      .
                    </p>
                    <p className="m-0 text-xs leading-relaxed text-muted">
                      It expires in 10 minutes. If it doesn’t arrive, check your spam folder.
                    </p>
                  </div>
                  <input
                    className="min-h-11 w-full min-w-0 rounded-lg border border-[#303a3e] bg-composer px-3 text-center text-lg tracking-[0.35em] text-ink outline-none focus-visible:border-[#55d188] focus-visible:shadow-[0_0_0_3px_rgb(85_209_136_/_15%)]"
                    id="verification-code"
                    name="verificationCode"
                    type="text"
                    aria-label="Email verification code"
                    aria-describedby="verification-instructions"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={32}
                    placeholder="000000"
                    value={verificationCode}
                    onChange={(event) => {
                      const nextCode = event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 6);
                      setVerificationCode(nextCode);
                      setMessage("");
                      if (nextCode.length === 6) {
                        void submitVerificationCode(nextCode);
                      }
                    }}
                    required
                  />
                  {message && (
                    <p
                      className={`m-0 text-xs leading-normal ${isCodeSentMessage ? "text-accent-light" : "text-[#ffaaaa]"}`}
                      role={isCodeSentMessage ? "status" : "alert"}
                    >
                      {message}
                    </p>
                  )}
                </div>
              ) : isRegistration ? (
                registrationFields.map(({ label, ...field }) => {
                  const error =
                    fieldErrors[field.name] || signupErrors[field.name];

                  return (
                    <div className="grid min-w-0 gap-2.5" key={field.name}>
                      <label
                        className="text-sm font-medium text-ink"
                        htmlFor={field.name}
                      >
                        {label}
                      </label>
                      <input
                        className="min-h-11 w-full min-w-0 rounded-lg border border-[#303a3e] bg-composer px-3 text-sm text-ink outline-none transition-[border-color,box-shadow] duration-[120ms] placeholder:text-[#6f817a] focus-visible:border-[#55d188] focus-visible:shadow-[0_0_0_3px_rgb(85_209_136_/_15%)] aria-[invalid=true]:border-[#f27a7a]"
                        {...field}
                        id={field.name}
                        name={field.name}
                        placeholder={
                          field.name === "email"
                            ? "Enter your email"
                            : `Enter your ${label.toLowerCase()}`
                        }
                        value={registration[field.name]}
                        onChange={handleAccountDetailsChange}
                        required
                        aria-invalid={Boolean(error)}
                        aria-describedby={
                          error ? `${field.name}-error` : undefined
                        }
                      />
                      {error && (
                        <span
                          className="text-xs leading-normal text-[#ffaaaa]"
                          id={`${field.name}-error`}
                          role="alert"
                        >
                          {error}
                        </span>
                      )}
                    </div>
                  );
                })
              ) : !isRegistration ? (
                <div className="grid min-w-0 gap-2.5">
                  <label
                    className="text-sm font-medium text-ink"
                    htmlFor="identifier"
                  >
                    Email or username
                  </label>
                  <input
                    className="min-h-11 w-full min-w-0 rounded-lg border border-[#303a3e] bg-composer px-3 text-sm text-ink outline-none transition-[border-color,box-shadow] duration-[120ms] placeholder:text-[#6f817a] focus-visible:border-[#55d188] focus-visible:shadow-[0_0_0_3px_rgb(85_209_136_/_15%)] aria-[invalid=true]:border-[#f27a7a]"
                    id="identifier"
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    maxLength={254}
                    placeholder="Enter your email or username"
                    value={credentials.identifier}
                    onChange={handleCredentialsChange}
                    required
                  />
                </div>
              ) : null}

              {(!isRegistration || !isVerificationPending) && (
                <div className="grid min-w-0 gap-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      className="text-sm font-medium text-ink"
                      htmlFor="password"
                    >
                      Password
                    </label>
                    {!isRegistration && (
                      <button
                        className="cursor-pointer border-0 bg-transparent p-0 text-xs font-medium text-[#55d188] hover:text-[#58ce87] focus-visible:outline-2 focus-visible:outline-[#48c97b] focus-visible:outline-offset-3"
                        type="button"
                        onClick={() => changeMode("forgot-password")}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      className="min-h-11 w-full min-w-0 rounded-lg border border-[#303a3e] bg-composer py-0 pr-12 pl-3 text-sm text-ink outline-none transition-[border-color,box-shadow] duration-[120ms] placeholder:text-[#6f817a] focus-visible:border-[#55d188] focus-visible:shadow-[0_0_0_3px_rgb(85_209_136_/_15%)] aria-[invalid=true]:border-[#f27a7a]"
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        isRegistration ? "new-password" : "current-password"
                      }
                      minLength={isRegistration ? 8 : undefined}
                      maxLength={128}
                      placeholder={
                        isRegistration
                          ? "Create a password"
                          : "Enter your password"
                      }
                      value={passwordValue}
                      onChange={(event) => {
                        passwordChange(event);
                        setSignupErrors((current) => ({
                          ...current,
                          password: undefined,
                        }));
                      }}
                      required
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={
                        passwordError ? "password-error" : undefined
                      }
                    />
                    <button
                      className="absolute top-1/2 right-3 grid h-8 w-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 focus-visible:outline-3 focus-visible:outline-[#48c97b] focus-visible:outline-offset-3"
                      type="button"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((visible) => !visible)}
                    >
                      <img
                        className="block"
                        src="/assets/password-eye.svg"
                        alt=""
                      />
                    </button>
                  </div>
                  {passwordError && (
                    <span
                      className="text-xs leading-normal text-[#ffaaaa]"
                      id="password-error"
                      role="alert"
                    >
                      {passwordError}
                    </span>
                  )}
                </div>
              )}

              {isRegistration ? (
                <div className="grid gap-3">
                  <button
                    className="min-h-11 w-full cursor-pointer rounded-lg border-0 bg-[#288653] px-6 py-2.5 text-sm font-semibold text-[#f4fff7] transition-[background,transform] duration-[120ms] hover:enabled:-translate-y-px hover:enabled:bg-[#31a262] focus-visible:outline-3 focus-visible:outline-[#48c97b] focus-visible:outline-offset-3 disabled:cursor-wait disabled:opacity-50"
                    type="submit"
                    disabled={
                      isSubmitting ||
                      (isVerificationPending && verificationCode.length !== 6)
                    }
                  >
                    {isSubmitting && isVerificationPending ? (
                      <span className="inline-flex items-center justify-center gap-2" role="status">
                        <svg
                          className="size-4 animate-spin motion-reduce:animate-none"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
                          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                        Verifying email...
                      </span>
                    ) : isSubmitting ? (
                      "Sending verification code..."
                    ) : isVerificationPending ? (
                      "Verify email"
                    ) : (
                      "Create account"
                    )}
                  </button>
                  {isVerificationPending && (
                    <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
                      <button
                        className={`cursor-pointer border-0 bg-transparent p-1 font-medium disabled:cursor-wait ${isSubmitting || resendSeconds > 0 ? "text-[#82918b]" : "text-[#55d188] hover:text-[#58ce87]"}`}
                        type="button"
                        disabled={isSubmitting || resendSeconds > 0}
                        onClick={async () => {
                          const result = await handleResendRegistrationCode();
                          const seconds = result.sent
                            ? result.resendAfterSeconds ?? 60
                            : result.retryAfterSeconds ?? 0;
                          if (seconds > 0) {
                            savePendingRegistration(registration.email, seconds);
                            setCurrentTime(Date.now());
                            setResendAvailableAt(Date.now() + seconds * 1000);
                          }
                          if (result.sent) setVerificationCode("");
                        }}
                      >
                        {resendSeconds > 0
                          ? `Resend code in ${resendSeconds}s`
                          : "Resend code"}
                      </button>
                      <span aria-hidden="true" className="text-muted">·</span>
                      <button className="cursor-pointer border-0 bg-transparent p-1 text-muted hover:text-ink" type="button" onClick={() => { clearPendingRegistration(); setIsVerificationPending(false); setResendAvailableAt(0); setVerificationCode(""); setMessage(""); }}>Change details</button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid gap-3">
                  <button
                    className="min-h-11 w-full cursor-pointer rounded-lg border-0 bg-[#288653] px-6 py-2.5 text-sm font-semibold text-[#f4fff7] transition-[background,transform] duration-[120ms] hover:enabled:-translate-y-px hover:enabled:bg-[#31a262] focus-visible:outline-3 focus-visible:outline-[#48c97b] focus-visible:outline-offset-3 disabled:cursor-wait disabled:opacity-70"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Signing in..." : "Sign in"}
                  </button>
                </div>
              )}

              {message && !(isRegistration && isVerificationPending) && (
                <p
                  className={`m-0 text-xs leading-normal ${message.startsWith("Verification code sent") || message.startsWith("Verification required") || message.startsWith("A new verification code") ? "text-accent-light" : "text-[#ffaaaa]"}`}
                  role={message.startsWith("Verification code sent") || message.startsWith("Verification required") || message.startsWith("A new verification code") ? "status" : "alert"}
                >
                  {message}
                </p>
              )}
            </form>

          </div>

          {!isVerificationPending && (
          <p className="mt-[22px] mb-0 text-center text-sm text-[#9ca9a5]">
            {isRegistration
              ? "Already have an account?"
              : "Don’t have an account?"}{" "}
            <button
              className="cursor-pointer border-0 bg-transparent p-0 font-medium text-[#55d188] hover:text-[#58ce87] focus-visible:outline-2 focus-visible:outline-[#48c97b] focus-visible:outline-offset-3"
              type="button"
              onClick={() => changeMode(isRegistration ? "login" : "register")}
            >
              {isRegistration ? "Sign in" : "Create account"}
            </button>
          </p>
          )}
        </div>

        <footer className="mt-8 flex justify-center text-xs text-[#6f817a] min-[761px]:mt-4">
          © {new Date().getFullYear()} EthioDev
        </footer>
      </section>
    </main>
  );
}
