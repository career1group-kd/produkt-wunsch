import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Product selections tracking for admin interface
export const productSelections = pgTable("product_selections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  hubspotContactId: varchar("hubspot_contact_id").notNull().unique(),
  selectedProducts: text("selected_products").array().notNull().default(sql`'{}'::text[]`),
  customRequests: jsonb("custom_requests").notNull().default(sql`'[]'::jsonb`),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Schema for custom request structure
const customRequestSchema = z.object({
  userInput: z.string(),
  proposedName: z.string(),
  category: z.string(),
  subcategory: z.string(),
});

export const insertProductSelectionSchema = createInsertSchema(productSelections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  customRequests: z.array(customRequestSchema).default([]),
});

export type InsertProductSelection = z.infer<typeof insertProductSelectionSchema>;
export type ProductSelection = typeof productSelections.$inferSelect;
export type CustomRequest = z.infer<typeof customRequestSchema>;
