import { CircleCheck, Clock3, Inbox } from "lucide-react";

export function TicketSummary({ counts }: { counts: { open: number; in_progress: number; waiting_on_user: number; resolved: number; closed: number } }) {
  const metrics = [
    { title: "Open or in progress", value: counts.open + counts.in_progress, Icon: Inbox, tone: "text-[var(--color-status-open-fg)]" },
    { title: "Waiting on requester", value: counts.waiting_on_user, Icon: Clock3, tone: "text-[var(--color-status-waiting-fg)]" },
    { title: "Resolved or closed", value: counts.resolved + counts.closed, Icon: CircleCheck, tone: "text-[var(--color-status-resolved-fg)]" },
  ];

  return <section aria-label="Ticket status overview" className="grid gap-4 sm:grid-cols-3">
    {metrics.map(({ title, value, Icon, tone }) => <dl key={title} className="telemetry-card">
      <dt className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
        <span>{title}</span>
        <Icon size={15} className={tone} aria-hidden="true" />
      </dt>
      <dd className="mt-2 font-mono text-3xl leading-none font-medium tracking-tight tabular-nums">{value}</dd>
    </dl>)}
  </section>;
}
