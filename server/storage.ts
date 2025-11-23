import { type User, type InsertUser, type ProductSelection, type InsertProductSelection } from "@shared/schema";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Product selections tracking
  saveProductSelection(selection: InsertProductSelection): Promise<ProductSelection>;
  getProductSelectionsByContact(hubspotContactId: string): Promise<ProductSelection[]>;
  getAllProductSelections(): Promise<ProductSelection[]>;
  getAllCustomRequests(): Promise<Array<{ 
    contactId: string; 
    userInput: string;
    proposedName: string;
    category: string;
    subcategory: string;
    createdAt: string;
  }>>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;

  constructor() {
    this.users = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async saveProductSelection(selection: InsertProductSelection): Promise<ProductSelection> {
    throw new Error("Not implemented in MemStorage");
  }

  async getProductSelectionsByContact(hubspotContactId: string): Promise<ProductSelection[]> {
    throw new Error("Not implemented in MemStorage");
  }

  async getAllProductSelections(): Promise<ProductSelection[]> {
    throw new Error("Not implemented in MemStorage");
  }

  async getAllCustomRequests(): Promise<Array<{ 
    contactId: string; 
    userInput: string;
    proposedName: string;
    category: string;
    subcategory: string;
    createdAt: string;
  }>> {
    throw new Error("Not implemented in MemStorage");
  }
}

// Database storage implementation using Drizzle ORM
import { db } from "./db";
import { users, productSelections } from "@shared/schema";
import { eq, sql as drizzleSql } from "drizzle-orm";

export class DbStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async saveProductSelection(selection: InsertProductSelection): Promise<ProductSelection> {
    // Use atomic upsert: insert with ON CONFLICT DO UPDATE
    const result = await db
      .insert(productSelections)
      .values(selection)
      .onConflictDoUpdate({
        target: productSelections.hubspotContactId,
        set: {
          selectedProducts: selection.selectedProducts,
          customRequests: selection.customRequests,
          updatedAt: drizzleSql`now()`,
        },
      })
      .returning();
    return result[0];
  }

  async getProductSelectionsByContact(hubspotContactId: string): Promise<ProductSelection[]> {
    return await db
      .select()
      .from(productSelections)
      .where(eq(productSelections.hubspotContactId, hubspotContactId))
      .orderBy(drizzleSql`${productSelections.createdAt} DESC`);
  }

  async getAllProductSelections(): Promise<ProductSelection[]> {
    return await db
      .select()
      .from(productSelections)
      .orderBy(drizzleSql`${productSelections.createdAt} DESC`);
  }

  async getAllCustomRequests(): Promise<Array<{ 
    contactId: string; 
    userInput: string;
    proposedName: string;
    category: string;
    subcategory: string;
    createdAt: string;
  }>> {
    const selections = await db
      .select()
      .from(productSelections)
      .where(drizzleSql`jsonb_array_length(${productSelections.customRequests}) > 0`)
      .orderBy(drizzleSql`${productSelections.createdAt} DESC`);

    // Flatten custom requests from all selections
    const customRequests: Array<{
      contactId: string;
      userInput: string;
      proposedName: string;
      category: string;
      subcategory: string;
      createdAt: string;
    }> = [];
    
    for (const selection of selections) {
      const requests = selection.customRequests as any[];
      if (Array.isArray(requests)) {
        for (const request of requests) {
          // Only include requests with valid data
          if (!request.userInput || !request.proposedName) {
            console.warn(`Skipping request with missing data for contact ${selection.hubspotContactId}`);
            continue;
          }

          customRequests.push({
            contactId: selection.hubspotContactId,
            userInput: request.userInput,
            proposedName: request.proposedName,
            category: request.category || "Spezialisierungen",
            subcategory: request.subcategory || "Sonstiges",
            createdAt: selection.createdAt.toISOString(),
          });
        }
      }
    }
    return customRequests;
  }
}

export const storage = new DbStorage();
