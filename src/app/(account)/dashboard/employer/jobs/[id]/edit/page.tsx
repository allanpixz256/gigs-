import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { getJob } from "@/lib/queries";
import { getActiveCategories, getLocations } from "@/lib/refdata";
import JobForm from "@/components/JobForm";
import type { JobInput } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const user = await requireUser(`/dashboard/employer/jobs/${id}/edit`);
  const data = Number.isInteger(id) ? await getJob(id) : null;
  if (!data || (data.job.employerId !== user.id && user.role !== "admin")) notFound();
  const t = await getT();
  const j = data.job;
  const initial: JobInput = {
    title: j.title, categorySlug: data.categorySlug ?? "", description: j.description, workersNeeded: j.workersNeeded,
    location: j.location, exactLocation: j.exactLocation ?? "", jobType: j.jobType, startDate: j.startDate ?? "", startTime: j.startTime ?? "",
    immediateStart: j.immediateStart, duration: j.duration ?? "", workingHours: j.workingHours ?? "", payMin: j.payMin, payMax: j.payMax,
    payFrequency: j.payFrequency, paymentMethod: j.paymentMethod, negotiable: j.negotiable, academicRequirement: j.academicRequirement,
    qualificationLevel: j.qualificationLevel ?? "certificate", studyField: j.studyField ?? "", requiredCerts: j.requiredCerts ?? "",
    requiredDocs: j.requiredDocs ?? "", experienceLevel: j.experienceLevel, skills: j.skills, languages: j.languages ?? "",
    otherRequirements: j.otherRequirements ?? "", responsibilities: j.responsibilities ?? "", benefits: j.benefits ?? "",
    safetyInfo: j.safetyInfo ?? "", deadline: j.deadline ?? "", applyMethod: j.applyMethod, allowChat: j.allowChat,
    contactPhone: j.contactPhone ?? "", contactWhatsapp: j.contactWhatsapp ?? "", urgent: j.status === "urgent", isQuickGig: j.isQuickGig,
    photos: data.photos.map((p) => p.url),
  };
  const [cats, locs] = await Promise.all([getActiveCategories(), getLocations()]);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="h2 mb-4">✏️ {t("mine.edit")}: {j.title}</h1>
      <JobForm editId={id} initial={initial} categories={cats.map((c) => ({ slug: c.slug, name: c.name }))} locations={locs.map((l) => l.name)} />
    </div>
  );
}
