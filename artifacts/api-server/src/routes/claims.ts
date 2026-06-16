import { Router } from "express";
import { db, claimsTable, usersTable, itemsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { requireApproved, requireAdmin } from "../lib/session";

const router = Router();

function formatClaim(
  claim: typeof claimsTable.$inferSelect,
  extra: { claimantName?: string | null; claimantPhone?: string | null; claimantEmail?: string | null; itemTitle?: string | null }
) {
  return {
    ...claim,
    claimantName: extra.claimantName ?? "Unknown",
    claimantPhone: extra.claimantPhone ?? "",
    claimantEmail: extra.claimantEmail ?? null,
    itemTitle: extra.itemTitle ?? null,
    createdAt: claim.createdAt.toISOString(),
    updatedAt: claim.updatedAt.toISOString(),
  };
}

router.get("/items/:id/claims", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const itemId = parseInt(req.params.id);
    if (isNaN(itemId)) return res.status(400).json({ error: "Invalid item ID" });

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
      .where(eq(claimsTable.itemId, itemId))
      .orderBy(sql`${claimsTable.createdAt} DESC`);

    res.json(rows.map((r) => formatClaim(r.claim, { claimantName: r.claimantName, claimantPhone: r.claimantPhone, claimantEmail: r.claimantEmail, itemTitle: r.itemTitle })));
  } catch (err) {
    req.log.error({ err }, "Failed to get item claims");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/items/:id/claims", requireApproved, async (req, res) => {
  try {
    const itemId = parseInt(req.params.id);
    if (isNaN(itemId)) return res.status(400).json({ error: "Invalid item ID" });

    const { description, evidenceText, evidenceFileKey } = req.body;
    if (!description || description.trim().length < 20) {
      return res.status(400).json({ error: "Description must be at least 20 characters and explain how you can prove ownership" });
    }

    const [item] = await db.select().from(itemsTable).where(eq(itemsTable.id, itemId));
    if (!item) return res.status(404).json({ error: "Item not found" });

    const [claim] = await db
      .insert(claimsTable)
      .values({
        itemId,
        claimantId: req.session.userId!,
        description,
        evidenceText: evidenceText ?? null,
        evidenceFileKey: evidenceFileKey ?? null,
      })
      .returning();

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, claim.claimantId));
    const [fetchedItem] = await db.select({ title: itemsTable.title }).from(itemsTable).where(eq(itemsTable.id, itemId));

    res.status(201).json(formatClaim(claim, { claimantName: user?.name, claimantPhone: user?.phone, claimantEmail: user?.email, itemTitle: fetchedItem?.title }));
  } catch (err) {
    req.log.error({ err }, "Failed to submit claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/claims/my", async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: "Authentication required" });

  try {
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
      .where(eq(claimsTable.claimantId, req.session.userId))
      .orderBy(sql`${claimsTable.createdAt} DESC`);

    res.json(rows.map((r) => formatClaim(r.claim, { claimantName: r.claimantName, claimantPhone: r.claimantPhone, claimantEmail: r.claimantEmail, itemTitle: r.itemTitle })));
  } catch (err) {
    req.log.error({ err }, "Failed to get user claims");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/claims/:id", async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: "Authentication required" });

  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid claim ID" });

    const [row] = await db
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
      .where(eq(claimsTable.id, id));

    if (!row) return res.status(404).json({ error: "Claim not found" });

    if (req.session.userRole !== "admin" && row.claim.claimantId !== req.session.userId) {
      return res.status(403).json({ error: "Access denied" });
    }

    res.json(formatClaim(row.claim, { claimantName: row.claimantName, claimantPhone: row.claimantPhone, claimantEmail: row.claimantEmail, itemTitle: row.itemTitle }));
  } catch (err) {
    req.log.error({ err }, "Failed to get claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/claims/:id/approve", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid claim ID" });

    const note = req.body?.note ?? null;
    const [claim] = await db
      .update(claimsTable)
      .set({ status: "approved", adminNote: note, updatedAt: new Date() })
      .where(eq(claimsTable.id, id))
      .returning();

    if (!claim) return res.status(404).json({ error: "Claim not found" });

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, claim.claimantId));
    const [item] = await db.select({ title: itemsTable.title }).from(itemsTable).where(eq(itemsTable.id, claim.itemId));
    res.json(formatClaim(claim, { claimantName: user?.name, claimantPhone: user?.phone, claimantEmail: user?.email, itemTitle: item?.title }));
  } catch (err) {
    req.log.error({ err }, "Failed to approve claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/claims/:id/reject", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid claim ID" });

    const note = req.body?.note ?? null;
    const [claim] = await db
      .update(claimsTable)
      .set({ status: "rejected", adminNote: note, updatedAt: new Date() })
      .where(eq(claimsTable.id, id))
      .returning();

    if (!claim) return res.status(404).json({ error: "Claim not found" });

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, claim.claimantId));
    const [item] = await db.select({ title: itemsTable.title }).from(itemsTable).where(eq(itemsTable.id, claim.itemId));
    res.json(formatClaim(claim, { claimantName: user?.name, claimantPhone: user?.phone, claimantEmail: user?.email, itemTitle: item?.title }));
  } catch (err) {
    req.log.error({ err }, "Failed to reject claim");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
