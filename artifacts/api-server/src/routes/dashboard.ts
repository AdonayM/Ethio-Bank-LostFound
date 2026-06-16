import { Router } from "express";
import { db, itemsTable, categoriesTable, usersTable, claimsTable } from "@workspace/db";
import { eq, sql, count } from "drizzle-orm";
import { GetRecentItemsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/dashboard/stats", async (req, res) => {
  try {
    const [stats] = await db
      .select({
        totalLost: sql<number>`COUNT(*) FILTER (WHERE ${itemsTable.type} = 'lost')`.mapWith(Number),
        totalFound: sql<number>`COUNT(*) FILTER (WHERE ${itemsTable.type} = 'found')`.mapWith(Number),
        totalResolved: sql<number>`COUNT(*) FILTER (WHERE ${itemsTable.status} = 'resolved')`.mapWith(Number),
        totalOpen: sql<number>`COUNT(*) FILTER (WHERE ${itemsTable.status} = 'open')`.mapWith(Number),
        totalMatched: sql<number>`COUNT(*) FILTER (WHERE ${itemsTable.status} = 'matched')`.mapWith(Number),
        total: count(),
      })
      .from(itemsTable);

    const [userStats] = await db
      .select({
        pendingUsers: sql<number>`COUNT(*) FILTER (WHERE ${usersTable.status} = 'pending')`.mapWith(Number),
      })
      .from(usersTable);

    const [claimStats] = await db
      .select({
        pendingClaims: sql<number>`COUNT(*) FILTER (WHERE ${claimsTable.status} = 'pending')`.mapWith(Number),
      })
      .from(claimsTable);

    const total = stats.total ?? 0;
    const totalResolved = stats.totalResolved ?? 0;
    const resolutionRate = total > 0 ? Math.round((totalResolved / total) * 100) : 0;

    res.json({
      totalLost: stats.totalLost ?? 0,
      totalFound: stats.totalFound ?? 0,
      totalResolved,
      totalOpen: stats.totalOpen ?? 0,
      totalMatched: stats.totalMatched ?? 0,
      resolutionRate,
      pendingUsers: userStats?.pendingUsers ?? 0,
      pendingClaims: claimStats?.pendingClaims ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/recent", async (req, res) => {
  try {
    const parsed = GetRecentItemsQueryParams.safeParse(req.query);
    const limit = parsed.success && parsed.data.limit ? Number(parsed.data.limit) : 10;

    const rows = await db
      .select({ item: itemsTable, categoryName: categoriesTable.name })
      .from(itemsTable)
      .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
      .orderBy(sql`${itemsTable.createdAt} DESC`)
      .limit(limit);

    const items = rows.map((r) => ({
      ...r.item,
      categoryName: r.categoryName ?? "Unknown",
      resolvedAt: r.item.resolvedAt ? r.item.resolvedAt.toISOString() : null,
      createdAt: r.item.createdAt.toISOString(),
      updatedAt: r.item.updatedAt.toISOString(),
    }));

    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Failed to get recent items");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/by-category", async (req, res) => {
  try {
    const rows = await db
      .select({
        categoryId: categoriesTable.id,
        categoryName: categoriesTable.name,
        lostCount: sql<number>`COUNT(*) FILTER (WHERE ${itemsTable.type} = 'lost')`.mapWith(Number),
        foundCount: sql<number>`COUNT(*) FILTER (WHERE ${itemsTable.type} = 'found')`.mapWith(Number),
        total: count(itemsTable.id),
      })
      .from(categoriesTable)
      .leftJoin(itemsTable, eq(itemsTable.categoryId, categoriesTable.id))
      .groupBy(categoriesTable.id, categoriesTable.name)
      .orderBy(sql`COUNT(${itemsTable.id}) DESC`);

    res.json(
      rows.map((r) => ({
        categoryId: r.categoryId,
        categoryName: r.categoryName,
        lostCount: r.lostCount ?? 0,
        foundCount: r.foundCount ?? 0,
        total: r.total ?? 0,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get items by category");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/by-location", async (req, res) => {
  try {
    const rows = await db
      .select({
        branch: itemsTable.branch,
        lostCount: sql<number>`COUNT(*) FILTER (WHERE ${itemsTable.type} = 'lost')`.mapWith(Number),
        foundCount: sql<number>`COUNT(*) FILTER (WHERE ${itemsTable.type} = 'found')`.mapWith(Number),
        total: count(itemsTable.id),
      })
      .from(itemsTable)
      .groupBy(itemsTable.branch)
      .orderBy(sql`COUNT(${itemsTable.id}) DESC`);

    res.json(
      rows.map((r) => ({
        branch: r.branch,
        lostCount: r.lostCount ?? 0,
        foundCount: r.foundCount ?? 0,
        total: r.total ?? 0,
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get items by location");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
