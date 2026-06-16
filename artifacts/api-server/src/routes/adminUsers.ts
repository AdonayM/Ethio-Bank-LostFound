import { Router } from "express";
import { db, usersTable, claimsTable, itemsTable, categoriesTable } from "@workspace/db";
import { eq, and, sql, count } from "drizzle-orm";
import { requireAdmin } from "../lib/session";

const router = Router();

function safeUser(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    accountNumber: u.accountNumber ?? null,
    role: u.role,
    status: u.status,
    adminNote: u.adminNote ?? null,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  };
}

router.get("/admin/users", requireAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    const conditions = [];
    if (status && status !== "all") {
      conditions.push(eq(usersTable.status, status as "pending" | "approved" | "rejected"));
    }

    const users = await db
      .select()
      .from(usersTable)
      .where(conditions.length > 0 ? conditions[0] : undefined)
      .orderBy(sql`${usersTable.createdAt} DESC`);

    res.json(users.map(safeUser));
  } catch (err) {
    req.log.error({ err }, "Failed to list users");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/admin/users/:id/approve", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid user ID" });

    const note = req.body?.note ?? null;
    const [user] = await db
      .update(usersTable)
      .set({ status: "approved", adminNote: note, updatedAt: new Date() })
      .where(eq(usersTable.id, id))
      .returning();

    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(safeUser(user));
  } catch (err) {
    req.log.error({ err }, "Failed to approve user");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/admin/users/:id/reject", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid user ID" });

    const note = req.body?.note ?? null;
    const [user] = await db
      .update(usersTable)
      .set({ status: "rejected", adminNote: note, updatedAt: new Date() })
      .where(eq(usersTable.id, id))
      .returning();

    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(safeUser(user));
  } catch (err) {
    req.log.error({ err }, "Failed to reject user");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/claims", requireAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    const conditions = [];
    if (status && status !== "all") {
      conditions.push(eq(claimsTable.status, status as "pending" | "approved" | "rejected"));
    }

    const rows = await db
      .select({
        claim: claimsTable,
        claimantName: usersTable.name,
        claimantPhone: usersTable.phone,
        claimantEmail: usersTable.email,
        itemTitle: itemsTable.title,
      })
      .from(claimsTable)
      .leftJoin(usersTable, eq(claimsTable.claimantId, usersTable.id))
      .leftJoin(itemsTable, eq(claimsTable.itemId, itemsTable.id))
      .where(conditions.length > 0 ? conditions[0] : undefined)
      .orderBy(sql`${claimsTable.createdAt} DESC`);

    res.json(rows.map((r) => ({
      ...r.claim,
      claimantName: r.claimantName ?? "Unknown",
      claimantPhone: r.claimantPhone ?? "",
      claimantEmail: r.claimantEmail ?? null,
      itemTitle: r.itemTitle ?? null,
      createdAt: r.claim.createdAt.toISOString(),
      updatedAt: r.claim.updatedAt.toISOString(),
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to list claims");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
