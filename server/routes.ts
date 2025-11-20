import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { categorizeProductRequest } from "./openai";
import { Client } from "@hubspot/api-client";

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

  // Save to HubSpot endpoint
  app.post("/api/save-to-hubspot", async (req, res) => {
    try {
      const { 
        contactId, 
        produkt_wunsch_kategorie_1, 
        produkt_wunsch_kategorie_2, 
        produkt_wunsch_kategorie_3 
      } = req.body;

      if (!contactId) {
        return res.status(400).json({ error: "contactId is required" });
      }

      console.log("Saving to HubSpot for contact:", contactId);
      console.log("Kategorie 1:", produkt_wunsch_kategorie_1);
      console.log("Kategorie 2:", produkt_wunsch_kategorie_2);
      console.log("Kategorie 3:", produkt_wunsch_kategorie_3);

      const hubspotClient = new Client({ accessToken: process.env.HUBSPOT_API_KEY });
      
      await hubspotClient.crm.contacts.basicApi.update(contactId, {
        properties: {
          produkt_wunsch_kategorie_1,
          produkt_wunsch_kategorie_2,
          produkt_wunsch_kategorie_3
        }
      });

      console.log("Successfully saved to HubSpot!");

      res.json({ 
        success: true,
        contactId,
        message: "Successfully saved to HubSpot"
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
