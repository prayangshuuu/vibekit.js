import { TicketDetail } from "@/components/ticket-detail";

export default async function TicketPage({ params }: PageProps<"/tickets/[id]">) {
  return <TicketDetail id={(await params).id} />;
}
