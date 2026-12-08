import ThemeToggle from "@/components/ThemeToggle";
import { getCurrentUser } from "@/lib/auth";
import { ApiError } from "@/lib/errors";

export default async function Home() {
  let user = null;
  let isInactive = false;

  try {
    user = await getCurrentUser();
  } catch (error) {
    if (error instanceof ApiError && error.code === "USER_INACTIVE") {
      isInactive = true;
    } else {
      throw error;
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <p className="text-base font-semibold tracking-tight text-foreground">
            IT Helpdesk
          </p>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-73px)] max-w-6xl items-center justify-center px-6 py-12">
        <section className="w-full max-w-lg rounded-lg border border-border bg-surface p-8 shadow-sm sm:p-10">
          <p className="text-sm font-medium text-accent">Ticket management</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
            Support requests, kept organized.
          </h1>
          <p className="mt-3 leading-7 text-muted">
            Sign in to manage helpdesk requests, assignments, comments, and ticket history.
          </p>

          {isInactive ? (
            <div className="mt-7 rounded-md border border-warning/30 bg-warning/10 p-4">
              <p className="font-medium text-foreground">Your account is inactive.</p>
              <p className="mt-1 text-sm text-muted">
                Please contact a helpdesk administrator.
              </p>
              <a
                className="mt-4 inline-flex rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-background"
                href="/auth/logout"
              >
                Log out
              </a>
            </div>
          ) : user ? (
            <div className="mt-7 flex flex-col gap-4 rounded-md border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-foreground">Welcome, {user.name}</p>
                <span className="mt-2 inline-flex rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">
                  {user.role}
                </span>
              </div>
              <a
                className="inline-flex justify-center rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface"
                href="/auth/logout"
              >
                Log out
              </a>
            </div>
          ) : (
            <a
              className="mt-7 inline-flex rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:opacity-90"
              href="/auth/login"
            >
              Log in with Auth0
            </a>
          )}
        </section>
      </main>
    </div>
  );
}
