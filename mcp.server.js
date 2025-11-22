// McpServer → MCP server ka main class
// StdioServerTransport → AI ke saath stdin/stdout ke through communication
// StreamableHTTPServerTransport → HTTP-based communication (abhi use nahi kiya)
// express → agar tum future me HTTP endpoints add karna chaho
// zod → input validation ke liye

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express from "express";
import * as z from "zod/v4";

// Create an MCP server
// Server ka name aur version define kiya
// Ye MCP ko identify karta hai, aur AI ke liye bhi info provide karta hai
const server = new McpServer({
  name: "demo-server",
  version: "1.0.0",
});

// registerTool → server ko ek tool expose karna
// Tool ka naam: "addTwoNumbers"
// Input schema: Zod ke through check karta hai ke a aur b numbers hi ho
// Function: dono numbers ko add karke return karta hai
server.registerTool(
  "addTwoNumbers",
  {
    title: "Add two numbers",
    description: "Add two numbers together",
    inputSchema: z.object({
      a: z.number().describe("The first Number"),
      b: z.number().describe("The second Number"),
    }),
  },

  async ({ a, b }) => {
    return {
      content: [{ type: "text", text: String(a + b) }],
    };
  }
);

// Start receiving messages on stdin and sending messages on stdout
// Ye stdin/stdout ke through AI aur MCP server ka connection banata hai
// AI jo bhi request bheje → server read karega
// Server ka response → AI ko STDOUT se send hoga
const transport = new StdioServerTransport();
await server.connect(transport);
