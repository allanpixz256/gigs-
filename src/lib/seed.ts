import { sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, locations } from "@/db/schema";
import { CATEGORY_SEED, LOCATION_SEED } from "./constants";

const g = globalThis as typeof globalThis & { __gigsSeed?: Promise<void> };

export function ensureSeed(): Promise<void> {
  if (!g.__gigsSeed) {
    g.__gigsSeed = run().catch((e) => {
      console.error("[seed] reference data failed", e);
      g.__gigsSeed = undefined;
    });
  }
  return g.__gigsSeed;
}

async function run() {
  const [{ n }] = (await db.execute(sql`select count(*)::int as n from categories`)).rows as { n: number }[];
  if (n > 0) return;

  await db.transaction(async (tx) => {
    await tx
      .insert(categories)
      .values(CATEGORY_SEED.map((c, i) => ({ ...c, sortOrder: i })));
    await tx.insert(locations).values(LOCATION_SEED);
  });
  console.log("[seed] reference data created");
}
