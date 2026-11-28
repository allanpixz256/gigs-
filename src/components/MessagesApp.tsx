"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { timeAgo } from "@/lib/format";
import { blockUserAction, sendMessageAction, unblockFromChatAction } from "@/app/actions/social";
import { Avatar } from "./ui";
import ReportButton from "./ReportButton";

type Conv = { id: number; jobId: number | null; jobTitle: string | null; otherId: number; otherName: string; otherAvatar: string | null; lastBody: string | null; lastAt: string; unread: number; blockedByMe: boolean; blockedMe: boolean };
type Msg = { id: number; senderId: number; body: string; createdAt: string };

export default function MessagesApp({ initialOpen, myId }: { initialOpen: number; myId: number }) {
  const t = useT();
  const router = useRouter();
  const [convs, setConvs] = useState<Conv[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(initialOpen);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const lastId = useRef(0);
  const openRef = useRef(open);
  const bottom = useRef<HTMLDivElement>(null);

  const poll = useCallback(async (reset = false) => {
    try {
      const after = reset ? 0 : lastId.current;
      const r = await fetch(`/api/chat?c=${openRef.current}&after=${after}`, { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      setConvs(d.conversations);
      setLoaded(true);
      if (openRef.current) {
        if (reset) setMsgs(d.messages);
        else if (d.messages.length) setMsgs((m) => [...m, ...d.messages.filter((x: Msg) => !m.some((y) => y.id === x.id))]);
        const all = d.messages as Msg[];
        if (all.length) lastId.current = Math.max(lastId.current, all[all.length - 1].id);
      }
    } catch {}
  }, []);

  useEffect(() => {
    openRef.current = open;
    lastId.current = 0;
    poll(true);
  }, [open, poll]);

  useEffect(() => {
    const id = setInterval(() => poll(false), 4000);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs.length]);

  const current = convs.find((c) => c.id === open);
  const canSend = current && !current.blockedByMe && !current.blockedMe;

  function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !open) return;
    setErr("");
    setText("");
    start(async () => {
      const r = await sendMessageAction(open, body);
      if (r.ok) {
        lastId.current = Math.max(lastId.current, r.message.id);
        setMsgs((m) => [...m, r.message]);
        poll(false);
      } else {
        setErr(t(r.error));
        setText(body);
      }
    });
  }

  const choose = (id: number) => {
    setMsgs([]);
    setOpen(id);
    router.replace(`/messages?c=${id}`, { scroll: false });
  };

  return (
    <div className="card grid h-[calc(100vh-15rem)] min-h-[480px] overflow-hidden md:grid-cols-[320px_1fr]">
      {/* conversation list */}
      <div className={`${open ? "hidden md:block" : "block"} overflow-y-auto border-slate-200 md:border-r`}>
        <h1 className="sticky top-0 border-b border-slate-100 bg-white px-4 py-3 text-lg font-extrabold text-navy">💬 {t("nav.messages")}</h1>
        {!loaded && <p className="p-4 text-slate-500">{t("common.loading")}</p>}
        {loaded && convs.length === 0 && <p className="p-6 text-center text-slate-500">{t("chat.empty")}</p>}
        <ul>
          {convs.map((c) => (
            <li key={c.id}>
              <button onClick={() => choose(c.id)} className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-mist ${c.id === open ? "bg-leaf-soft/60" : ""}`}>
                <Avatar name={c.otherName} src={c.otherAvatar} size={46} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><span className={`truncate ${c.unread ? "font-extrabold" : "font-semibold"} text-navy`}>{c.otherName}</span><span className="shrink-0 text-xs text-slate-500">{timeAgo(c.lastAt, t)}</span></span>
                  {c.jobTitle && <span className="block truncate text-xs font-semibold text-leaf-dark">💼 {c.jobTitle}</span>}
                  <span className={`block truncate text-sm ${c.unread ? "font-semibold text-ink" : "text-slate-500"}`}>{c.lastBody ?? t("chat.noMessages")}</span>
                </span>
                {c.unread > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-leaf px-1.5 text-xs font-bold text-white">{c.unread}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* thread */}
      <div className={`${open ? "flex" : "hidden md:flex"} min-h-0 flex-col`}>
        {!current ? (
          <div className="flex flex-1 items-center justify-center p-6 text-center text-slate-500"><div><p className="text-5xl" aria-hidden>💬</p><p className="mt-2 font-semibold">{t("chat.select")}</p></div></div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-slate-100 px-3 py-2.5">
              <button className="flex h-10 w-10 items-center justify-center rounded-full bg-mist md:hidden" aria-label={t("common.back")} onClick={() => { setOpen(0); router.replace("/messages"); }}>←</button>
              <Avatar name={current.otherName} src={current.otherAvatar} size={42} />
              <div className="min-w-0 flex-1">
                <Link href={`/workers/${current.otherId}`} className="block truncate font-extrabold text-navy hover:underline">{current.otherName}</Link>
                {current.jobTitle && current.jobId && <Link href={`/jobs/${current.jobId}`} className="block truncate text-xs font-semibold text-leaf-dark hover:underline">💼 {current.jobTitle}</Link>}
              </div>
              <details className="relative">
                <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full bg-mist text-xl" aria-label="Menu">⋮</summary>
                <div className="absolute right-0 z-10 mt-1 w-56 space-y-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <Link href={`/workers/${current.otherId}`} className="block text-sm font-semibold text-navy hover:underline">👤 {t("chat.viewProfile")}</Link>
                  <ReportButton targetType="conversation" targetId={current.id} label={t("chat.report")} className="text-sm font-semibold text-red-700" />
                  {current.blockedByMe ? (
                    <button className="text-sm font-semibold text-navy" onClick={() => start(async () => { await unblockFromChatAction(current.otherId); poll(false); })}>✅ {t("chat.unblock")}</button>
                  ) : (
                    <button className="text-sm font-semibold text-red-700" onClick={() => { if (window.confirm(t("chat.confirmBlock"))) start(async () => { await blockUserAction(current.otherId); poll(false); }); }}>🚫 {t("chat.block")}</button>
                  )}
                </div>
              </details>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto bg-mist/60 p-3" aria-live="polite">
              {msgs.length === 0 && <p className="py-8 text-center text-sm text-slate-500">{t("chat.noMessages")}</p>}
              {msgs.map((m) => {
                const mine = m.senderId === myId;
                return (
                  <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-3xl px-4 py-2 ${mine ? "rounded-br-md bg-navy text-white" : "rounded-bl-md bg-white text-ink shadow-sm"}`}>
                      <p className="whitespace-pre-wrap break-words">{m.body}</p>
                      <p className={`mt-0.5 text-right text-[11px] ${mine ? "text-white/70" : "text-slate-400"}`}>{new Date(m.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottom} />
            </div>
            {current.blockedByMe && <p className="bg-red-50 px-4 py-2 text-center text-sm font-semibold text-red-700">🚫 {t("chat.youBlocked")}</p>}
            {current.blockedMe && <p className="bg-red-50 px-4 py-2 text-center text-sm font-semibold text-red-700">🚫 {t("chat.blockedYou")}</p>}
            {err && <p className="px-4 py-1 text-sm font-medium text-red-700">{err}</p>}
            <form onSubmit={send} className="flex items-end gap-2 border-t border-slate-100 p-3">
              <label htmlFor="chat-input" className="sr-only">{t("chat.type")}</label>
              <textarea id="chat-input" rows={1} disabled={!canSend} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(e); } }} placeholder={t("chat.type")} className="input max-h-32 min-h-12 flex-1 resize-none rounded-3xl" maxLength={2000} />
              <button disabled={!canSend || pending || !text.trim()} className="btn btn-primary h-12 w-12 !p-0" aria-label={t("act.send")}>➤</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
