import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, locations, profiles } from "@/db/schema";

export async function getLocations() {
  return db.select().from(locations).where(eq(locations.active, true)).orderBy(asc(locations.kind), asc(locations.name));
}

export async function getActiveCategories() {
  return db.select().from(categories).where(eq(categories.active, true)).orderBy(asc(categories.sortOrder), asc(categories.id));
}

export async function getProfileLocation(userId: number | undefined) {
  if (!userId) return null;
  const [p] = await db.select({ l: profiles.location }).from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return p?.l?.split(",")[0].trim() || null;
}
