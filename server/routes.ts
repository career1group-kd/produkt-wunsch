import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { categorizeProductRequest } from "./openai";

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

      // TODO: Implement actual HubSpot API integration here
      // For now, just return success
      // 
      // Example:
      // const hubspotClient = new hubspot.Client({ accessToken: process.env.HUBSPOT_API_KEY });
      // await hubspotClient.crm.contacts.basicApi.update(contactId, {
      //   properties: {
      //     produkt_wunsch_kategorie_1,
      //     produkt_wunsch_kategorie_2,
      //     produkt_wunsch_kategorie_3
      //   }
      // });

      res.json({ 
        success: true,
        contactId,
        message: "Data prepared for HubSpot (integration pending)"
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
