
import {
  Activity,
  AlertTriangle,
  Database,
  ShieldCheck,
} from "lucide-react";

const areas = [
  {
    title: "Incident activity",
    description: "Incident volume, severity and status distribution.",
    icon: AlertTriangle,
  },
  {
    title: "Event stream",
    description: "Incoming system events and service activity.",
    icon: Activity,
  },
  {
    title: "Detection engine",
    description: "Detection runs and anomaly information.",
    icon: ShieldCheck,
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-3 text-[10px] font-semibold tracking-[0.2em] text-[var(--accent)]">
            OPERATIONS / OVERVIEW
          </p>

          <h1 className="text-3xl font-semibold tracking-tight text-[#292d27]">
            Operations overview
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">
            Monitor incidents, inspect system activity and understand
            operational health from one workspace.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 sm:self-auto">
          <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
          <span className="text-[11px] font-medium text-[var(--muted)]">
            API integration pending
          </span>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {areas.map((area) => {
          const Icon = area.icon;

          return (
            <div
              key={area.title}
              className="border border-[var(--border)] bg-[var(--surface)] p-5 transition-shadow hover:shadow-[var(--shadow-soft)]"
            >
              <div className="mb-7 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--surface-secondary)] text-[var(--accent)]">
                <Icon size={19} strokeWidth={1.7} />
              </div>

              <h2 className="text-sm font-semibold text-[var(--foreground)]">
                {area.title}
              </h2>

              <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
                {area.description}
              </p>

              <div className="mt-5 border-t border-[var(--border)] pt-3">
                <span className="text-[10px] font-medium tracking-wide text-[var(--warning)]">
                  WAITING FOR DATA CONNECTION
                </span>
              </div>
            </div>
          );
        })}
      </section>

      <section className="border border-[var(--border)] bg-[var(--surface)] p-6 md:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--sage-soft)] text-[var(--sage)]">
            <Database size={21} />
          </div>

          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold tracking-[0.17em] text-[var(--sage)]">
              WORKSPACE INITIALIZED
            </p>

            <h2 className="mt-2 text-lg font-semibold">
              Your operations workspace is ready.
            </h2>

            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              The interface is connected to the application layout.
              The next step is connecting verified NestJS API responses
              so that incidents, events and detection information
              appear here.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
