import express from "express";
import dotenv from "dotenv";

import { createAgent } from "langchain";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

const app = express();
dotenv.config();

const PORT = process.env.PORT || 3000;

app.use(express.json());  // Parse JSON bodies

const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.0-flash-exp",  // Use valid model name (gemini-2.5-flash may not exist yet)
    api_key: process.env.GOOGLE_API_KEY,
    temperature: 0.7,
});

// Tool: Restaurant Menu Tool
const getMenuTool = new DynamicStructuredTool({
    name: "getMenu",
    description: "Get the menu of a restaurant",
    schema: z.object({
        restaurant: z.string().describe("The name of the restaurant"),
    }),
    func: async ({ restaurant }) => {
        // Mock menu - replace with real data source
        return `Here is the menu for ${restaurant}:
            - Appetizer: Salad ($10)
            - Main: Steak ($25) 
            - Dessert: Cake ($8)`;
    },
});

// Create agent (v1 style - no separate executor needed)
const agent = createAgent({
    model,
    tools: [getMenuTool],
    systemPrompt: "You are a helpful restaurant assistant. Use the getMenu tool when asked about menus.",  // Simple string, not ChatPromptTemplate
    verbose: true,
    maxIterations: 2,
    returnIntermediateSteps: true,
});

console.log("Agent created successfully");

app.get("/", async (req, res) => {
    try {
        const result = await agent.invoke({     // Direct invoke on agent
            messages: [{ role: "user", content: "Get the menu for McDonalds" }]
        });
        
        // Extract final answer
        const finalMessage = result.messages[result.messages.length - 1];
        res.json({ 
            answer: finalMessage.content,
            fullTrace: result 
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Agent execution failed", details: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});