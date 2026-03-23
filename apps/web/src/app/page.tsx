import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { CoordinateTicker } from "@/components/coordinate-ticker";

export default async function Home() {
  const session = await getSession();

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      {/* Radial glow behind hero */}
      <div
        className="pointer-events-none absolute left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2"
        style={{
          width: "min(800px, 100vw)",
          height: "600px",
          background: "radial-gradient(ellipse at center, var(--primary) 0%, transparent 70%)",
          opacity: 0.06,
        }}
      />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="flex items-center gap-2">
          <div className="relative h-2 w-2">
            <div className="findme-pulse" style={{ color: "var(--primary)" }} />
            <div className="absolute inset-0 rounded-full bg-primary" />
          </div>
          <span className="font-heading text-sm font-semibold tracking-tight">FindMe</span>
        </div>
        {session ? (
          <Button asChild size="sm">
            <Link href="/dashboard">Dashboard</Link>
          </Button>
        ) : (
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">Sign in</Link>
          </Button>
        )}
      </nav>

      {/* Hero */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-32">
        <div className="flex max-w-2xl flex-col items-center">
          {/* Live coordinate display */}
          <CoordinateTicker />

          <h1
            className="mt-6 text-center font-heading text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.05] font-semibold tracking-tight"
            style={{ animationDelay: "100ms" }}
          >
            Your location,<br />always streaming
          </h1>

          <p
            className="mt-5 max-w-md text-center text-base leading-relaxed text-muted-foreground sm:text-lg"
            style={{ animationDelay: "200ms" }}
          >
            Continuous GPS tracking from your iPhone. A dashboard to see where you are and a query engine to explore where you've been.
          </p>

          <div className="mt-9 flex items-center gap-3" style={{ animationDelay: "300ms" }}>
            {session ? (
              <Button asChild size="lg">
                <Link href="/dashboard">Open dashboard</Link>
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link href="/login">Get started</Link>
              </Button>
            )}
            <Button asChild variant="outline" size="lg">
              <a href="https://github.com/rayhanadev/find-me" target="_blank" rel="noopener noreferrer">
                Source
              </a>
            </Button>
          </div>
        </div>

        {/* How it works — inline, not a grid */}
        <div className="mt-24 flex items-start gap-12 text-center sm:gap-16">
          <Step label="Pair" desc="6-digit code from the dashboard" />
          <Divider />
          <Step label="Stream" desc="Background GPS from the iOS app" />
          <Divider />
          <Step label="Query" desc="Search your history, export CSV" />
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 px-6 py-5 text-center text-xs text-muted-foreground/50 sm:px-10">
        <a
          href="https://github.com/rayhanadev"
          target="_blank"
          rel="noopener noreferrer"
          className="transition-colors duration-150 hover:text-muted-foreground"
        >
          @rayhanadev
        </a>
      </footer>
    </div>
  );
}

function Step({ label, desc }: { label: string; desc: string }) {
  return (
    <div className="max-w-[140px]">
      <p className="text-sm font-medium text-foreground">{label}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}

function Divider() {
  return (
    <div className="mt-2 h-px w-8 bg-border" />
  );
}
