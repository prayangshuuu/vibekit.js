import { TicketDetail } from "@/components/ticket-detail";

export default async function AdminTicketPage({ params }: PageProps<"/admin/tickets/[id]">) {
  return <TicketDetail id={(await params).id} admin />;
}
