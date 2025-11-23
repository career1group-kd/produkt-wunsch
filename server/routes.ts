import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { categorizeProductRequest } from "./openai";
import { Client } from "@hubspot/api-client";
import { productHierarchy } from "../shared/products";

export async function registerRoutes(app: Express): Promise<Server> {
  // Categorize product request endpoint
  app.post("/api/categorize", async (req, res) => {
    try {
      const { requestText, categories } = req.body;

      if (!requestText || typeof requestText !== "string") {
        return res.status(400).json({ error: "requestText is required" });
      }

      if (!categories || !Array.isArray(categories)) {
        return res.status(400).json({ error: "categories array is required" });
      }

      const result = await categorizeProductRequest(requestText, categories);
      
      res.json(result);
    } catch (error: any) {
      console.error("Categorization error:", error);
      res.status(500).json({ 
        error: "Failed to categorize request",
        message: error.message 
      });
    }
  });

  // Load contact data from HubSpot
  app.get("/api/load-contact/:contactId", async (req, res) => {
    try {
      const { contactId } = req.params;

      if (!contactId) {
        return res.status(400).json({ error: "contactId is required" });
      }

      console.log("Loading contact data from HubSpot:", contactId);

      const hubspotClient = new Client({ accessToken: process.env.HUBSPOT_API_KEY });
      
      const contact = await hubspotClient.crm.contacts.basicApi.getById(
        contactId,
        ["produkt_wunsch_kategorie_1", "produkt_wunsch_kategorie_2", "produkt_wunsch_kategorie_3"]
      );

      const properties = contact.properties || {};

      console.log("Loaded contact properties:", properties);

      res.json({ 
        success: true,
        produkt_wunsch_kategorie_1: properties.produkt_wunsch_kategorie_1 || "",
        produkt_wunsch_kategorie_2: properties.produkt_wunsch_kategorie_2 || "",
        produkt_wunsch_kategorie_3: properties.produkt_wunsch_kategorie_3 || ""
      });
    } catch (error: any) {
      console.error("HubSpot load error:", error);
      res.status(500).json({ 
        error: "Failed to load contact from HubSpot",
        message: error.message 
      });
    }
  });

  // Migrate legacy product wishes to new format
  app.post("/api/migrate-product-wishes", async (req, res) => {
    try {
      const { contactId, legacyWishes } = req.body;

      // Validation
      if (!contactId) {
        return res.status(400).json({ error: "contactId is required" });
      }

      if (!legacyWishes || typeof legacyWishes !== "string") {
        return res.status(400).json({ error: "legacyWishes (string) is required" });
      }

      console.log("Migrating legacy wishes for contact:", contactId);
      console.log("Legacy data:", legacyWishes);

      // First, verify the contact exists in HubSpot
      try {
        const hubspotClient = new Client({ accessToken: process.env.HUBSPOT_API_KEY });
        await hubspotClient.crm.contacts.basicApi.getById(contactId, []);
        console.log(`Contact ${contactId} verified in HubSpot`);
      } catch (verifyError: any) {
        console.error("Contact verification failed:", verifyError);
        if (verifyError.code === 404 || verifyError.message?.includes("not found")) {
          return res.status(404).json({ 
            error: "Contact not found in HubSpot",
            message: `Contact ID ${contactId} wurde nicht in HubSpot gefunden. Bitte überprüfen Sie:\n1. Ist die Contact ID korrekt?\n2. Hat der API-Key Zugriff auf diesen Contact?\n3. Wurde der Contact möglicherweise gelöscht?`,
            contactId
          });
        }
        // Other errors during verification
        return res.status(502).json({
          error: "Failed to verify contact in HubSpot",
          message: verifyError.message,
          contactId
        });
      }

      // Parse legacy wishes (multiline text or semicolon-separated)
      const wishLines = legacyWishes
        .split(/[\n;]/)
        .map(line => line.trim())
        .filter(line => line.length > 0);

      if (wishLines.length === 0) {
        return res.status(400).json({ error: "No valid wishes found in legacyWishes" });
      }

      console.log("Parsed wish lines:", wishLines);

      // Prepare categories in the format expected by categorizeProductRequest
      const categoriesForAI = productHierarchy.map(cat => ({
        label: cat.label,
        children: cat.children?.map(sub => ({ label: sub.label }))
      }));

      // Categorize each wish using OpenAI
      const categorizedWishes = [];
      const failedWishes = [];
      
      for (const wish of wishLines) {
        try {
          const categorized = await categorizeProductRequest(wish, categoriesForAI);
          categorizedWishes.push({
            original: wish,
            ...categorized
          });
        } catch (error: any) {
          console.warn(`Could not categorize wish "${wish}":`, error);
          // Track failed wishes but continue
          failedWishes.push({ wish, error: error.message });
          // Add to "Sonstiges" as fallback
          categorizedWishes.push({
            original: wish,
            proposedName: wish,
            category: "Sonstiges",
            subcategory: "Sonstiges"
          });
        }
      }

      console.log("Categorized wishes:", categorizedWishes);
      if (failedWishes.length > 0) {
        console.warn("Some wishes failed categorization:", failedWishes);
      }

      // Build the new format
      const categoriesSet1 = new Set<string>();
      const categoriesSet2 = new Set<string>();
      const allProductTexts: string[] = [];

      categorizedWishes.forEach(wish => {
        categoriesSet1.add(wish.category);
        categoriesSet2.add(wish.subcategory);
        allProductTexts.push(wish.proposedName);
      });

      const transformedData = {
        produkt_wunsch_kategorie_1: Array.from(categoriesSet1).join("; "),
        produkt_wunsch_kategorie_2: Array.from(categoriesSet2).join("; "),
        produkt_wunsch_kategorie_3: allProductTexts.join("\n")
      };

      console.log("Transformed data:", transformedData);

      // Save to HubSpot
      try {
        const hubspotClient = new Client({ accessToken: process.env.HUBSPOT_API_KEY });
        
        await hubspotClient.crm.contacts.basicApi.update(contactId, {
          properties: transformedData
        });

        console.log("Successfully migrated and saved to HubSpot!");
      } catch (hubspotError: any) {
        console.error("HubSpot save error:", hubspotError);
        
        // Check if it's a 404 - contact not found
        if (hubspotError.code === 404 || hubspotError.message?.includes("not found")) {
          return res.status(404).json({ 
            error: "Contact not found in HubSpot",
            message: `Contact ID ${contactId} wurde nicht in HubSpot gefunden. Bitte überprüfen Sie:\n1. Ist die Contact ID korrekt?\n2. Hat der API-Key Zugriff auf diesen Contact?\n3. Wurde der Contact möglicherweise gelöscht?`,
            contactId,
            transformedData // Still return the transformed data for debugging
          });
        }
        
        return res.status(502).json({ 
          error: "Failed to save to HubSpot",
          message: hubspotError.message,
          transformedData // Still return the transformed data for debugging
        });
      }

      // Save to database for admin interface
      try {
        const customRequestsForDb = categorizedWishes.map(wish => ({
          userInput: wish.original,
          proposedName: wish.proposedName,
          category: wish.category,
          subcategory: wish.subcategory
        }));

        await storage.saveProductSelection({
          hubspotContactId: contactId,
          selectedProducts: [], // Migration only has custom requests, no standard selections
          customRequests: customRequestsForDb
        });
        console.log("Successfully saved migration data to database!");
      } catch (dbError: any) {
        console.error("Database save error during migration:", dbError);
        // Don't fail the entire request if database save fails
        // HubSpot is the primary storage
      }

      res.json({ 
        success: true,
        contactId,
        transformedData,
        originalWishCount: wishLines.length,
        categorizedCount: categorizedWishes.length,
        failedCount: failedWishes.length,
        failedWishes: failedWishes.length > 0 ? failedWishes : undefined,
        message: "Successfully migrated and saved to HubSpot and database"
      });
    } catch (error: any) {
      console.error("Migration error:", error);
      
      // Check if it's an OpenAI timeout/service error
      if (error.message?.includes("timeout") || error.message?.includes("OpenAI")) {
        return res.status(503).json({ 
          error: "AI categorization service unavailable",
          message: error.message 
        });
      }
      
      res.status(500).json({ 
        error: "Failed to migrate product wishes",
        message: error.message 
      });
    }
  });

  // Save to HubSpot endpoint
  app.post("/api/save-to-hubspot", async (req, res) => {
    try {
      const { 
        contactId, 
        produkt_wunsch_kategorie_1, 
        produkt_wunsch_kategorie_2, 
        produkt_wunsch_kategorie_3,
        selectedProducts = [],
        customRequests = []
      } = req.body;

      if (!contactId) {
        return res.status(400).json({ error: "contactId is required" });
      }

      console.log("Saving to HubSpot for contact:", contactId);
      console.log("Kategorie 1:", produkt_wunsch_kategorie_1);
      console.log("Kategorie 2:", produkt_wunsch_kategorie_2);
      console.log("Kategorie 3:", produkt_wunsch_kategorie_3);
      console.log("Selected Products:", selectedProducts);
      console.log("Custom Requests:", customRequests);

      const hubspotClient = new Client({ accessToken: process.env.HUBSPOT_API_KEY });
      
      // Save to HubSpot
      await hubspotClient.crm.contacts.basicApi.update(contactId, {
        properties: {
          produkt_wunsch_kategorie_1,
          produkt_wunsch_kategorie_2,
          produkt_wunsch_kategorie_3
        }
      });

      console.log("Successfully saved to HubSpot!");

      // Save to database for admin interface
      try {
        await storage.saveProductSelection({
          hubspotContactId: contactId,
          selectedProducts,
          customRequests
        });
        console.log("Successfully saved to database!");
      } catch (dbError: any) {
        console.error("Database save error:", dbError);
        // Don't fail the entire request if database save fails
        // HubSpot is the primary storage
      }

      res.json({ 
        success: true,
        contactId,
        message: "Successfully saved to HubSpot and database"
      });
    } catch (error: any) {
      console.error("HubSpot save error:", error);
      res.status(500).json({ 
        error: "Failed to save to HubSpot",
        message: error.message 
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
