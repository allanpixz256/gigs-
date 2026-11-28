"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { startConversationAction } from "@/app/actions/social";

export default function ChatButton({
  otherId,
  jobId,
  label,
  className = "btn btn-navy btn-sm",
  next,
}: {
  otherId: number;
  jobId?: number;
  label?: string;
  className?: string;
  next?: string;
}) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        className={className}
        onClick={() =>
          start(async () => {
            setErr("");
            const r = await startConversationAction(otherId, jobId);
            if (r.ok) router.push(`/messages?c=${r.id}`);
            else if (r.error === "err.login") router.push(`/login?next=${encodeURIComponent(next ?? "/messages")}`);
            else setErr(r.error);
          })
        }
      >
        💬 {label ?? t("chat.message")}
      </button>
      {err && <span className="mt-1 text-xs font-medium text-red-700">{t(err)}</span>}
    </span>
  );
}
