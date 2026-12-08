# Kertas Kerja Generator — MCP Server

This Model Context Protocol (MCP) server enables AI coding agents (Antigravity, Claude Desktop, Cursor, Windsurf, etc.) to help users draft, validate, export raw JSON for the web form, and directly generate USIM JkPA-formatted Kertas Kerja PDFs.

## Available Tools

| Tool | Purpose |
| --- | --- |
| `get_paperwork_schema` | Returns the exact JSON schema, USIM formatting rules, and a blank template. |
| `list_usim_references` | Returns official USIM venues, clubs, departments, roles, pax suggestions, and preset list. |
| `get_preset` | Returns a complete pre-filled sample preset (`kepimpinan`, `teknologi`, `kemasyarakatan`). |
| `validate_paperwork` | Normalizes & validates a Kertas Kerja JSON payload and calculates total income, expenses, and balance. |
| `save_paperwork_json` | Writes a ready-to-import `.json` file (compatible with **Import Fail (.json)** in the web app). |
| `generate_paperwork_pdf` | Directly renders the USIM-formatted `.pdf` (Cover Page + Main Body + Lampiran A/B/C) and optionally saves the companion `.json`. |

Also exposes:
- **Resource:** `paperwork://schema`
- **Prompt:** `draft_kertas_kerja`

## Setup Instructions

First, make sure dependencies are installed in the repository root:

```bash
npm install
```

### 1. Antigravity (`~/.gemini/config/mcp_config.json`)

Add this entry inside `mcpServers` in `~/.gemini/config/mcp_config.json`:

```json
{
  "mcpServers": {
    "kertas-kerja-generator": {
      "command": "node",
      "args": [
        "C:/Users/user/Documents/Github Project/Kertas Kerja Generator/mcp/server.mjs"
      ]
    }
  }
}
```

> Replace the path with your local clone path if you run it on another machine.

### 2. Claude Desktop / Cursor / Windsurf

Add the same `mcpServers` block to your client's MCP configuration file (e.g., `claude_desktop_config.json` or `.cursor/mcp.json`).

## Example Workflow with a Coding Agent

1. Give your agent rough notes, a WhatsApp message, or an existing `.json` / document for your event.
2. The agent calls `get_paperwork_schema` and `list_usim_references`, drafts the structured JSON, and validates it with `validate_paperwork`.
3. Choose either:
   - **`save_paperwork_json`** → creates a `.json` file you can import directly into the web app (`Import Fail (.json)` or `Tampal JSON`) for minor edits.
   - **`generate_paperwork_pdf`** → generates the final USIM-formatted `.pdf` (and optional companion `.json`) immediately!
