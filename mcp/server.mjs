#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { renderToFile } from '@react-pdf/renderer';
import { z } from 'zod';

import {
  USIM_VENUES,
  USIM_CLUBS,
  USIM_DEPARTMENTS,
  USIM_ROLES,
  USIM_PAX_SUGGESTIONS
} from '../src/data/usimData.js';
import { USIM_PRESETS } from '../src/data/usimPresets.js';
import {
  PAPERWORK_SCHEMA_VERSION,
  createDefaultPaperworkData,
  normalizePaperworkData,
  validatePaperworkData,
  buildExportPayload
} from '../src/utils/paperworkSchema.js';
import {
  buildPaperWorkDocument,
  registerPaperWorkFonts
} from '../src/pdf/buildPaperWorkDocument.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const USIM_LOGO_PATH = path.join(projectRoot, 'src', 'assets', 'usim-logo.png');
const ARIAL_FONT_PATH = path.join(projectRoot, 'src', 'assets', 'arial.ttf');
const ARIAL_BOLD_FONT_PATH = path.join(projectRoot, 'src', 'assets', 'arialbd.ttf');

const PAPERWORK_SCHEMA_GUIDE = {
  schemaVersion: PAPERWORK_SCHEMA_VERSION,
  description:
    'Data schema for Kertas Kerja Generator (USIM JkPA format). Compatible with both the web app Import/Export JSON feature and direct PDF generation.',
  rules: [
    'All dates in eventMeta.startDate and eventMeta.endDate use ISO format YYYY-MM-DD (e.g., "2026-11-14").',
    'eventMeta.collaborator is optional; leave as "" if none.',
    'Names in committee and signatures may include or omit "bin"/"binti"; the PDF generator automatically strips bin/binti/b./bt. per USIM JkPA guidelines.',
    'Core student committee roles are OBLIGATORY and rendered in exact order in Lampiran A: 1. director (Pengarah), 2. deputyDirector (Timbalan Pengarah), 3. secretary (Setiausaha), 4. treasurer (Bendahari). Each requires both name and matric.',
    'itinerary is an array of day objects (1, 2, 3, or more days). Each day has date (e.g., "14 November 2026 (Sabtu)"), timeRange (e.g., "8:00 Pagi - 5:30 Petang"), venue, and activities ([{ time: "0800", activity: "..." }]).',
    'financials.expenses categories: "Breakfast", "Lunch", "Dinner", "Logistik", "Cenderamata", "Lain-lain". There is NO per-pax food price cap.',
    'financials.expenses[].fundSource should match one of financials.income[].source (or "Peruntukan Mengurus").'
  ],
  blankTemplate: createDefaultPaperworkData()
};

const server = new McpServer({
  name: 'kertas-kerja-generator',
  version: '1.0.0'
});

// Resource: Schema & formatting guide
server.registerResource(
  'paperwork-schema',
  'paperwork://schema',
  {
    title: 'Kertas Kerja JSON Schema & Formatting Guide',
    description: 'Complete JSON structure, validation rules, and blank template for USIM Kertas Kerja Generator.',
    mimeType: 'application/json'
  },
  async (uri) => ({
    contents: [
      {
        uri: uri.href,
        mimeType: 'application/json',
        text: JSON.stringify(PAPERWORK_SCHEMA_GUIDE, null, 2)
      }
    ]
  })
);

// Tool 1: get_paperwork_schema
server.registerTool(
  'get_paperwork_schema',
  {
    title: 'Get Kertas Kerja Schema',
    description:
      'Returns the complete JSON schema, USIM JkPA formatting rules, obligatory fields (Pengarah, Timbalan Pengarah, Setiausaha, Bendahari, multi-day itinerary), and a blank JSON template that can be filled and imported into the web app or rendered to PDF.',
    inputSchema: {}
  },
  async () => ({
    content: [
      {
        type: 'text',
        text: JSON.stringify(PAPERWORK_SCHEMA_GUIDE, null, 2)
      }
    ]
  })
);

// Tool 2: list_usim_references
server.registerTool(
  'list_usim_references',
  {
    title: 'List USIM Reference Data & Presets',
    description:
      'Returns official USIM venues, clubs/associations, departments/faculties, committee roles, participant suggestions, and available sample presets.',
    inputSchema: {
      category: z
        .enum(['all', 'venues', 'clubs', 'departments', 'roles', 'pax', 'presets'])
        .optional()
        .default('all')
        .describe('Optional category filter to reduce payload size.')
    }
  },
  async ({ category = 'all' }) => {
    const presetSummaries = USIM_PRESETS.map((p) => ({
      id: p.id,
      title: p.title,
      subtitle: p.subtitle,
      category: p.category,
      days: Array.isArray(p.data.itinerary) ? p.data.itinerary.length : 1
    }));

    const map = {
      venues: { venues: USIM_VENUES },
      clubs: { clubs: USIM_CLUBS },
      departments: { departments: USIM_DEPARTMENTS },
      roles: { roles: USIM_ROLES },
      pax: { paxSuggestions: USIM_PAX_SUGGESTIONS },
      presets: { presets: presetSummaries },
      all: {
        venues: USIM_VENUES,
        clubs: USIM_CLUBS,
        departments: USIM_DEPARTMENTS,
        roles: USIM_ROLES,
        paxSuggestions: USIM_PAX_SUGGESTIONS,
        presets: presetSummaries
      }
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(map[category] || map.all, null, 2)
        }
      ]
    };
  }
);

// Tool 3: get_preset
server.registerTool(
  'get_preset',
  {
    title: 'Get Sample USIM Preset Data',
    description:
      'Returns a complete pre-filled USIM Kertas Kerja JSON payload by preset ID (kepimpinan, teknologi, or kemasyarakatan) to use as a reference or starting template.',
    inputSchema: {
      presetId: z
        .enum(['kepimpinan', 'teknologi', 'kemasyarakatan'])
        .default('kepimpinan')
        .describe('ID of the USIM preset to retrieve.')
    }
  },
  async ({ presetId }) => {
    const preset = USIM_PRESETS.find((p) => p.id === presetId) || USIM_PRESETS[0];
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              id: preset.id,
              title: preset.title,
              category: preset.category,
              exportPayload: buildExportPayload(preset.data)
            },
            null,
            2
          )
        }
      ]
    };
  }
);

// Tool 4: validate_paperwork
server.registerTool(
  'validate_paperwork',
  {
    title: 'Validate Kertas Kerja Data',
    description:
      'Normalizes and validates a Kertas Kerja JSON object (direct form data or exported { schemaVersion, data } envelope). Checks all required fields including Pengarah, Timbalan Pengarah, Setiausaha, Bendahari, and multi-day itinerary, and computes financial totals.',
    inputSchema: {
      paperworkData: z
        .record(z.string(), z.any())
        .describe('The Kertas Kerja JSON object (either raw form data or wrapped export payload).')
    }
  },
  async ({ paperworkData }) => {
    try {
      const result = validatePaperworkData(paperworkData);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2)
          }
        ]
      };
    } catch (err) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Validation failed: ${err.message}`
          }
        ]
      };
    }
  }
);

// Tool 5: save_paperwork_json
server.registerTool(
  'save_paperwork_json',
  {
    title: 'Save Kertas Kerja Raw JSON File',
    description:
      'Normalizes, validates, and writes a Kertas Kerja JSON file to disk. The saved .json file can be directly imported into the Kertas Kerja Generator web app via "Import Fail (.json)" or "Tampal JSON".',
    inputSchema: {
      paperworkData: z
        .record(z.string(), z.any())
        .describe('The Kertas Kerja JSON object to save.'),
      outputPath: z
        .string()
        .min(1)
        .describe('Absolute or relative file path where the .json file should be written (e.g., "./output/kertas_kerja_data.json").'),
      allowDraft: z
        .boolean()
        .optional()
        .default(false)
        .describe('If true, saves the normalized JSON even if some required fields are still incomplete.')
    }
  },
  async ({ paperworkData, outputPath, allowDraft = false }) => {
    try {
      const validation = validatePaperworkData(paperworkData);
      if (!validation.valid && !allowDraft) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  saved: false,
                  message: 'Validation failed. Fix missing required fields or pass allowDraft: true to save a partial draft.',
                  errors: validation.errors
                },
                null,
                2
              )
            }
          ]
        };
      }

      const resolvedPath = path.resolve(outputPath);
      await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
      const payload = buildExportPayload(validation.data);
      await fs.writeFile(resolvedPath, JSON.stringify(payload, null, 2), 'utf8');

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                saved: true,
                outputPath: resolvedPath,
                valid: validation.valid,
                warnings: validation.valid ? [] : validation.errors,
                summary: validation.summary
              },
              null,
              2
            )
          }
        ]
      };
    } catch (err) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Failed to save JSON: ${err.message}`
          }
        ]
      };
    }
  }
);

// Tool 6: generate_paperwork_pdf
server.registerTool(
  'generate_paperwork_pdf',
  {
    title: 'Generate USIM Kertas Kerja PDF',
    description:
      'Validates Kertas Kerja JSON data and renders the formatted USIM JkPA PDF directly to disk (Cover Page with USIM crest, Main Body, Lampiran A, multi-day Lampiran B, Lampiran C). Optionally also saves the companion raw .json file for web app re-import.',
    inputSchema: {
      paperworkData: z
        .record(z.string(), z.any())
        .describe('Complete Kertas Kerja JSON object (either raw form data or wrapped export payload).'),
      outputPdfPath: z
        .string()
        .min(1)
        .describe('Absolute or relative file path for the generated .pdf file.'),
      saveJsonPath: z
        .string()
        .optional()
        .describe('Optional file path to also write the companion raw .json file for importing into the web app.')
    }
  },
  async ({ paperworkData, outputPdfPath, saveJsonPath }) => {
    try {
      const validation = validatePaperworkData(paperworkData);
      if (!validation.valid) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  generated: false,
                  message: 'Validation failed. Please fill all required fields before generating the PDF.',
                  errors: validation.errors
                },
                null,
                2
              )
            }
          ]
        };
      }

      registerPaperWorkFonts({
        arialFontSrc: ARIAL_FONT_PATH,
        arialBoldFontSrc: ARIAL_BOLD_FONT_PATH
      });

      const resolvedPdfPath = path.resolve(outputPdfPath);
      await fs.mkdir(path.dirname(resolvedPdfPath), { recursive: true });

      const usimLogoBuffer = await fs.readFile(USIM_LOGO_PATH);
      const docElement = buildPaperWorkDocument({
        data: normalizePaperworkData(validation.data),
        usimLogoSrc: { data: usimLogoBuffer, format: 'png' }
      });

      await renderToFile(docElement, resolvedPdfPath);

      let resolvedJsonPath = null;
      if (saveJsonPath) {
        resolvedJsonPath = path.resolve(saveJsonPath);
        await fs.mkdir(path.dirname(resolvedJsonPath), { recursive: true });
        await fs.writeFile(
          resolvedJsonPath,
          JSON.stringify(buildExportPayload(validation.data), null, 2),
          'utf8'
        );
      }

      const stat = await fs.stat(resolvedPdfPath);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                generated: true,
                outputPdfPath: resolvedPdfPath,
                pdfSizeBytes: stat.size,
                savedJsonPath: resolvedJsonPath,
                summary: validation.summary
              },
              null,
              2
            )
          }
        ]
      };
    } catch (err) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Failed to generate PDF: ${err.message}`
          }
        ]
      };
    }
  }
);

// Prompt: Guided Kertas Kerja drafting workflow
server.registerPrompt(
  'draft_kertas_kerja',
  {
    title: 'Draft USIM Kertas Kerja',
    description: 'Guides an AI agent to draft a complete USIM Kertas Kerja JSON and generate both the importable JSON and formatted PDF.',
    argsSchema: {
      programBrief: z
        .string()
        .describe('Description of the event/program (name, dates, organizer, venue, committee, itinerary, budget, etc.).')
    }
  },
  ({ programBrief }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: [
            'Help me prepare a complete USIM JkPA Kertas Kerja using the kertas-kerja-generator MCP tools.',
            'Steps:',
            '1. Call get_paperwork_schema and list_usim_references to ensure official USIM naming and exact JSON schema compliance.',
            '2. Draft the full paperworkData JSON from the brief below, ensuring:',
            '   - All 4 core student committee roles are included in order: Pengarah (director), Timbalan Pengarah (deputyDirector), Setiausaha (secretary), Bendahari (treasurer).',
            '   - Multi-day programs use separate objects in the itinerary array (one per day).',
            '   - Food expenses have no per-pax cap; reflect realistic program budgets.',
            '3. Call validate_paperwork to verify there are no missing fields and review the financial totals.',
            '4. Ask or use save_paperwork_json / generate_paperwork_pdf to output the importable .json and formatted .pdf.',
            '',
            `Program brief:\n${programBrief}`
          ].join('\n')
        }
      }
    ]
  })
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Kertas Kerja Generator MCP server running on stdio');
}

main().catch((err) => {
  console.error('Fatal error in Kertas Kerja Generator MCP server:', err);
  process.exit(1);
});
