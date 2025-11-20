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

  const httpServer = createServer(app);

  return httpServer;
}
