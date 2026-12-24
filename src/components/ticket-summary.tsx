import { CircleCheck, Clock3, Inbox } from "lucide-react";

export function TicketSummary({ counts }: { counts: { open: number; in_progress: number; waiting_on_user: number; resolved: number; closed: number } }) {
  const metrics = [
    { title: "Open or in progress", value: counts.open + counts.in_progress, Icon: Inbox },
    { title: "Waiting on requester", value: counts.waiting_on_user, Icon: Clock3 },
    { title: "Resolved or closed", value: counts.resolved + counts.closed, Icon: CircleCheck },
  ];

  return <section aria-label="Ticket status overview" className="panel overflow-hidden">
    <dl className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      {metrics.map(({ title, value, Icon }) => <div key={title} className="flex items-center gap-3 px-4 py-3 sm:px-5 sm:py-4">
        <Icon size={17} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <dt className="min-w-0 flex-1 text-sm font-medium text-muted-foreground">{title}</dt>
        <dd className="text-xl leading-none font-semibold tabular-nums">{value}</dd>
      </div>)}
    </dl>
  </section>;
}
