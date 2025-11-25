// Load .env file (API keys waghera)
import dotenv from "dotenv";
dotenv.config();

// MCP Client import
import { Client } from "@modelcontextprotocol/sdk/client/index.js";

// Transport jo server ko STDIN/STDOUT ke zariye run karega
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

// Gemini AI SDK
import { GoogleGenAI } from "@google/genai";

// Gemini tools store karne ke liye array
const tools = [];

// Gemini ko initialize kar rahe hain
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// MCP server ko run karne ke liye transport
// Yeh basically "node mcp.server.js" run karta hai
const transport = new StdioClientTransport({
  command: "node",
  args: ["mcp.server.js"],
});

// Client create (client ka name + version)
const client = new Client({
  name: "example-client",
  version: "1.0.0",
});

// Server se connection ban gaya!
await client.connect(transport);

// ===============================
// STEP 1: MCP SERVER SE TOOLS LENA
// ===============================
client.listTools().then(async (response) => {
  // response.tools = jitne bhi tools server ne register kiye
  response.tools.forEach((tool) => {
    const properties = {};

    // tool.inputSchema = tool ke input field (a, b, etc)
    // Hum Gemini ke format ke hisaab se JSON bana rahe hain
    for (const key in tool.inputSchema) {
      properties[key] = {
        type: "number", // Gemini ko pata chale ye number hai
        description: `The ${key}`, // Basic description
      };
    }

    // Gemini-standard function declaration format
    tools.push({
      name: tool.name,
      description: tool.description,
      parameters: {
        type: "OBJECT",
        properties,
        required: tool.inputSchema.required || [], // important
      },
    });
  });

  console.log("Converted Tools for Gemini:", tools);

  // ===============================
  // STEP 2: AI ko tool-support ke sath query bhejna
  // ===============================
  const aiResponse = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: "Add 2 and 3", // User prompt
    config: {
      tools: [
        {
          functionDeclarations: tools, // AI ko bataya humare tools ye hain
        },
      ],
    },
  });

  console.log("*** AI Response FunctionCalls:", aiResponse.functionCalls);

  // ===============================
  // STEP 3: AI ne jo tool call kiya usko MCP server ko forward karna
  // ===============================
  aiResponse.functionCalls.forEach(async (call) => {
    const toolResponse = await client.callTool({
      name: call.name, // kis tool ko call karna hai
      arguments: call.args, // AI ne kya arguments bheje
    });

    console.log("...Tool Response:", toolResponse);
  });
});
