import dotenv from "dotenv";
dotenv.config();
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { GoogleGenAI, Type } from "@google/genai";

const tools = [];

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const transport = new StdioClientTransport({
  command: "node",
  args: ["mcp.server.js"],
});

const client = new Client({
  name: "example-client",
  version: "1.0.0",
});

await client.connect(transport);

// jis format mai gemini tools ko accept krta hai, aus format mai humne convert kra hain...
client.listTools().then(async (response) => {
  response.tools.forEach((tool) => {
    const properties = {};
    for (const key in tool.inputSchema) {
      properties[key] = { type: "number", description: `The ${key}` };
    }

    tools.push({
      name: tool.name,
      description: tool.description,
      parameters: {
        type: "OBJECT",
        properties,
        required: tool.inputSchema.required || [],
      },
    });
  });

  console.log(tools); // returns array of tools

  const aiResponse = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: "Add 2 and 3",
    config: {
      tools: [
        {
          functionDeclarations: tools,
        },
      ],
    },
  });

  console.log("***Ai response:", aiResponse.functionCalls);

  aiResponse.functionCalls.forEach(async (call) => {
    const toolResponse = await client.callTool({
      name: call.name,
      arguments: call.args,
    });

    console.log("...Tool Respone:", toolResponse);
  });
});
