import { db } from "@/db";
import { documents, files } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { DOC_KINDS } from "@/lib/constants";

export const dynamic = "force-dynamic";

const MAX = 5 * 1024 * 1024;

function sniff(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.subarray(0, 4).toString() === "%PDF") return "application/pdf";
  return null;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "err.login" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  const kind = String(form.get("kind") ?? "");
  if (!(file instanceof File) || !["avatar", "job_photo", "document"].includes(kind)) {
    return Response.json({ error: "err.invalid" }, { status: 400 });
  }
  if (file.size > MAX) return Response.json({ error: "err.fileTooBig" }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) return Response.json({ error: "err.fileType" }, { status: 415 });
  if (kind !== "document" && mime === "application/pdf") return Response.json({ error: "err.fileType" }, { status: 415 });

  const [row] = await db
    .insert(files)
    .values({
      ownerId: user.id,
      kind,
      mime,
      name: file.name.slice(0, 120),
      size: buf.length,
      isPrivate: kind === "document",
      data: buf,
    })
    .returning({ id: files.id });

  if (kind === "document") {
    const dk = String(form.get("docKind") ?? "certificate");
    await db.insert(documents).values({
      userId: user.id,
      fileId: row.id,
      title: (String(form.get("title") ?? "") || file.name).slice(0, 120),
      kind: (DOC_KINDS as readonly string[]).includes(dk) ? dk : "other",
    });
  }
  return Response.json({ id: row.id, url: `/api/files/${row.id}` });
}
