import { Router } from "express";
import { db, itemsTable, categoriesTable } from "@workspace/db";
import { eq, and, ilike, gte, lte, or, ne, sql } from "drizzle-orm";
import {
  CreateItemBody,
  UpdateItemBody,
  ResolveItemBody,
  ListItemsQueryParams,
  GetItemParams,
  UpdateItemParams,
  DeleteItemParams,
  ResolveItemParams,
  GetItemMatchesParams,
} from "@workspace/api-zod";

const router = Router();

function buildItemRow(item: typeof itemsTable.$inferSelect, categoryName: string) {
  return {
    ...item,
    categoryName,
    resolvedAt: item.resolvedAt ? item.resolvedAt.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

router.get("/items", async (req, res) => {
  try {
    const parsed = ListItemsQueryParams.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid query parameters" });
    }

    const { type, status, categoryId, search, location, dateFrom, dateTo } = parsed.data;

    const conditions = [];

    if (type && type !== "all") {
      conditions.push(eq(itemsTable.type, type as "lost" | "found"));
    }
    if (status && status !== "all") {
      conditions.push(eq(itemsTable.status, status as "open" | "matched" | "resolved"));
    }
    if (categoryId) {
      conditions.push(eq(itemsTable.categoryId, Number(categoryId)));
    }
    if (search) {
      conditions.push(
        or(
          ilike(itemsTable.title, `%${search}%`),
          ilike(itemsTable.description, `%${search}%`),
          ilike(itemsTable.brand, `%${search}%`),
          ilike(itemsTable.color, `%${search}%`)
        )!
      );
    }
    if (location) {
      conditions.push(ilike(itemsTable.branch, `%${location}%`));
    }
    if (dateFrom) {
      conditions.push(gte(itemsTable.incidentDate, dateFrom));
    }
    if (dateTo) {
      conditions.push(lte(itemsTable.incidentDate, dateTo));
    }

    const rows = await db
      .select({
        item: itemsTable,
        categoryName: categoriesTable.name,
      })
      .from(itemsTable)
      .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(sql`${itemsTable.createdAt} DESC`);

    const items = rows.map((r) => buildItemRow(r.item, r.categoryName ?? "Unknown"));
    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Failed to list items");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/items", async (req, res) => {
  try {
    const parsed = CreateItemBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.message });
    }

    const data = parsed.data;
    const [item] = await db
      .insert(itemsTable)
      .values({
        type: data.type as "lost" | "found",
        title: data.title,
        description: data.description,
        categoryId: data.categoryId,
        location: data.location,
        branch: data.branch,
        incidentDate: data.incidentDate,
        reporterName: data.reporterName,
        reporterPhone: data.reporterPhone,
        reporterEmail: data.reporterEmail ?? null,
        reporterAccountNumber: data.reporterAccountNumber ?? null,
        color: data.color ?? null,
        brand: data.brand ?? null,
        serialNumber: data.serialNumber ?? null,
        additionalDetails: data.additionalDetails ?? null,
      })
      .returning();

    const [category] = await db
      .select({ name: categoriesTable.name })
      .from(categoriesTable)
      .where(eq(categoriesTable.id, item.categoryId));

    res.status(201).json(buildItemRow(item, category?.name ?? "Unknown"));
  } catch (err) {
    req.log.error({ err }, "Failed to create item");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/items/:id", async (req, res) => {
  try {
    const parsed = GetItemParams.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid item ID" });
    }

    const [row] = await db
      .select({ item: itemsTable, categoryName: categoriesTable.name })
      .from(itemsTable)
      .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
      .where(eq(itemsTable.id, parsed.data.id));

    if (!row) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json(buildItemRow(row.item, row.categoryName ?? "Unknown"));
  } catch (err) {
    req.log.error({ err }, "Failed to get item");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/items/:id", async (req, res) => {
  try {
    const paramsParsed = UpdateItemParams.safeParse(req.params);
    const bodyParsed = UpdateItemBody.safeParse(req.body);
    if (!paramsParsed.success) {
      return res.status(400).json({ error: "Invalid item ID" });
    }
    if (!bodyParsed.success) {
      return res.status(400).json({ error: bodyParsed.error.message });
    }

    const id = paramsParsed.data.id;
    const updates: Partial<typeof itemsTable.$inferInsert> = {};
    const data = bodyParsed.data;

    if (data.status) updates.status = data.status as "open" | "matched" | "resolved";
    if (data.title) updates.title = data.title;
    if (data.description) updates.description = data.description;
    if (data.categoryId) updates.categoryId = data.categoryId;
    if (data.location) updates.location = data.location;
    if (data.branch) updates.branch = data.branch;
    if ("color" in data) updates.color = data.color ?? null;
    if ("brand" in data) updates.brand = data.brand ?? null;
    if ("serialNumber" in data) updates.serialNumber = data.serialNumber ?? null;
    if ("additionalDetails" in data) updates.additionalDetails = data.additionalDetails ?? null;
    updates.updatedAt = new Date();

    const [item] = await db
      .update(itemsTable)
      .set(updates)
      .where(eq(itemsTable.id, id))
      .returning();

    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    const [category] = await db
      .select({ name: categoriesTable.name })
      .from(categoriesTable)
      .where(eq(categoriesTable.id, item.categoryId));

    res.json(buildItemRow(item, category?.name ?? "Unknown"));
  } catch (err) {
    req.log.error({ err }, "Failed to update item");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/items/:id", async (req, res) => {
  try {
    const parsed = DeleteItemParams.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid item ID" });
    }

    const [deleted] = await db
      .delete(itemsTable)
      .where(eq(itemsTable.id, parsed.data.id))
      .returning();

    if (!deleted) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete item");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/items/:id/resolve", async (req, res) => {
  try {
    const paramsParsed = ResolveItemParams.safeParse(req.params);
    const bodyParsed = ResolveItemBody.safeParse(req.body);
    if (!paramsParsed.success) {
      return res.status(400).json({ error: "Invalid item ID" });
    }

    const id = paramsParsed.data.id;
    const resolvedNote = bodyParsed.success ? (bodyParsed.data.resolvedNote ?? null) : null;

    const [item] = await db
      .update(itemsTable)
      .set({
        status: "resolved",
        resolvedAt: new Date(),
        resolvedNote,
        updatedAt: new Date(),
      })
      .where(eq(itemsTable.id, id))
      .returning();

    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    const [category] = await db
      .select({ name: categoriesTable.name })
      .from(categoriesTable)
      .where(eq(categoriesTable.id, item.categoryId));

    res.json(buildItemRow(item, category?.name ?? "Unknown"));
  } catch (err) {
    req.log.error({ err }, "Failed to resolve item");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/items/:id/matches", async (req, res) => {
  try {
    const parsed = GetItemMatchesParams.safeParse(req.params);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid item ID" });
    }

    const [sourceRow] = await db
      .select({ item: itemsTable })
      .from(itemsTable)
      .where(eq(itemsTable.id, parsed.data.id));

    if (!sourceRow) {
      return res.status(404).json({ error: "Item not found" });
    }

    const source = sourceRow.item;
    const oppositeType = source.type === "lost" ? "found" : "lost";

    const candidates = await db
      .select({ item: itemsTable, categoryName: categoriesTable.name })
      .from(itemsTable)
      .leftJoin(categoriesTable, eq(itemsTable.categoryId, categoriesTable.id))
      .where(
        and(
          eq(itemsTable.type, oppositeType),
          eq(itemsTable.categoryId, source.categoryId),
          ne(itemsTable.status, "resolved"),
          ne(itemsTable.id, source.id)
        )
      )
      .limit(5);

    res.json(candidates.map((r) => buildItemRow(r.item, r.categoryName ?? "Unknown")));
  } catch (err) {
    req.log.error({ err }, "Failed to get matches");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
