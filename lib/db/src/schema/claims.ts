import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { itemsTable } from "./items";

export const claimStatusEnum = pgEnum("claim_status", ["pending", "approved", "rejected"]);

export const claimsTable = pgTable("claims", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").notNull().references(() => itemsTable.id, { onDelete: "cascade" }),
  claimantId: integer("claimant_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  evidenceText: text("evidence_text"),
  evidenceFileKey: text("evidence_file_key"),
  status: claimStatusEnum("status").notNull().default("pending"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Claim = typeof claimsTable.$inferSelect;
