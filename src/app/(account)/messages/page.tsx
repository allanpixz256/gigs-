import { requireUser } from "@/lib/auth";
import MessagesApp from "@/components/MessagesApp";

export const dynamic = "force-dynamic";

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const user = await requireUser("/messages");
  return <MessagesApp initialOpen={Number(c) || 0} myId={user.id} />;
}
