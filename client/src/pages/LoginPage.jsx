import { Navigate, useLocation } from "react-router";
import { ThemeSwitch } from "../components/ThemeSwitch.jsx";
import { LoginForm } from "../features/auth/LoginForm.jsx";
import { useMe } from "../features/auth/queries.js";
import { TeamIllustration } from "../features/auth/TeamIllustration.jsx";

export function LoginPage() {
  const { data: user } = useMe();
  const { state } = useLocation();

  if (user) return <Navigate to={state?.from ?? "/candidates"} replace />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-login-page p-4 md:p-8">
      <title>Sign in · Rematch</title>
      <ThemeSwitch className="absolute top-4 right-4 md:right-8" />
      <main className="grid w-full max-w-5xl rounded-3xl bg-surface shadow-xl shadow-black/10 max-lg:max-w-md lg:min-h-[40rem] lg:grid-cols-2">
        <div className="flex flex-col justify-center px-6 py-10 sm:px-12">
          <div className="mb-8 text-center">
            <div className="mb-5 flex items-center justify-center gap-2 text-lg font-semibold tracking-tight">
              <img src="/favicon.svg" alt="" className="size-8" />
              Rematch
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
          </div>
          <LoginForm />
        </div>
        <div className="m-4 flex flex-col justify-between overflow-hidden rounded-2xl bg-login-panel max-lg:hidden">
          <div className="px-10 pt-14 text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">Good people deserve a second look</h2>
            <p className="mx-auto mt-3 max-w-sm text-muted">
              Rematch finds past candidates who fit your new role, and shows you why.
            </p>
          </div>
          <TeamIllustration className="mt-8 block w-full" />
        </div>
      </main>
    </div>
  );
}
