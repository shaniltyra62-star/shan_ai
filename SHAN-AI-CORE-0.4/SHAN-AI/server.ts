import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.5-flash-lite']);

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function resolveModel(requested?: string): string {
  if (requested && ALLOWED_MODELS.has(requested)) {
    return requested;
  }
  return 'gemini-2.5-flash';
}

function resolveThinkingLevel(level?: string): ThinkingLevel | undefined {
  if (level === 'LOW') return ThinkingLevel.LOW;
  if (level === 'MEDIUM') return ThinkingLevel.MEDIUM;
  if (level === 'HIGH') return ThinkingLevel.HIGH;
  return undefined;
}

function parseGeminiError(error: unknown): { status: number; message: string; code?: string } {
  const errObj = error as { status?: number; message?: string; code?: string };
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;
  const rawMessage = errObj?.message || 'Unexpected error communicating with Gemini API.';

  if (status === 403 || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: 'Gemini API access denied. Verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 400 && rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message: 'Invalid Gemini API key. Check Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Rate limit or quota reached for the selected Gemini tier.',
    };
  }
  return { status, message: rawMessage, code: errObj?.code };
}

interface ChatAttachment {
  name: string;
  mimeType: string;
  data: string; // base64 for binary/images, or utf-8 text
  isText?: boolean;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
  attachments?: ChatAttachment[];
}

async function createServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '15mb' }));

  // Health & Provider Diagnostics (never exposes secrets)
  app.get('/api/health', (_req, res) => {
    const ai = getAiClient();
    res.json({
      status: 'ok',
      service: 'SHAN AI Command Bridge',
      geminiConfigured: Boolean(ai),
      activeModel: 'gemini-2.5-flash',
      supportedModels: Array.from(ALLOWED_MODELS),
      architecture: 'React SPA + Express Bridge (FastAPI Phase 2 Ready)',
      timestamp: new Date().toISOString(),
    });
  });

  // Multi-turn AI Chat with multimodal attachment support
  app.post('/api/gemini/chat', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in server environment (Settings > Secrets).',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    try {
      const {
        model,
        messages,
        systemInstruction,
        thinkingLevel,
        memories,
      } = req.body as {
        model?: string;
        messages?: ChatTurn[];
        systemInstruction?: string;
        thinkingLevel?: string;
        memories?: string[];
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const selectedModel = resolveModel(model);
      const memoryBlock =
        Array.isArray(memories) && memories.length > 0
          ? `\n\nApproved User Context & Memories:\n${memories.map((m) => `- ${m}`).join('\n')}`
          : '';

      const baseInstruction =
        systemInstruction ||
        'You are SHAN, an intelligent, poised, and precise personal AI assistant modeled after a refined JARVIS command interface. Deliver clear, structured, actionable answers without unnecessary fluff. Never claim to have executed local Windows OS or Android hardware actions unless a connected agent explicitly confirms execution.';

      const contents = messages.map((turn) => {
        const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

        if (Array.isArray(turn.attachments)) {
          for (const att of turn.attachments) {
            if (att.isText) {
              parts.push({
                text: `[Attached File: ${att.name}]\n\`\`\`\n${att.data}\n\`\`\``,
              });
            } else if (att.data && att.mimeType) {
              parts.push({
                inlineData: {
                  mimeType: att.mimeType,
                  data: att.data,
                },
              });
            }
          }
        }

        if (turn.content && turn.content.trim().length > 0) {
          parts.push({ text: turn.content });
        } else if (parts.length === 0) {
          parts.push({ text: 'Please analyze the attached file.' });
        }

        return {
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts,
        };
      });

      const resolvedThinking = resolveThinkingLevel(thinkingLevel);
      const config: Record<string, unknown> = {
        systemInstruction: `${baseInstruction}${memoryBlock}`,
      };

      if (resolvedThinking && selectedModel === 'gemini-2.5-flash') {
        config.thinkingConfig = { thinkingLevel: resolvedThinking };
      }

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents,
        config,
      });

      res.json({
        text: response.text ?? '',
        modelUsed: selectedModel,
        usage: response.usageMetadata ?? null,
      });
    } catch (error) {
      const parsed = parseGeminiError(error);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  // Fast Voice / Overview Command Endpoint
  app.post('/api/gemini/command', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in server environment (Settings > Secrets).',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    try {
      const { prompt, memories, voiceMode } = req.body as {
        prompt?: string;
        memories?: string[];
        voiceMode?: boolean;
      };

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const memoryContext =
        Array.isArray(memories) && memories.length > 0
          ? `\nUser Preferences:\n${memories.slice(0, 6).map((m) => `- ${m}`).join('\n')}`
          : '';

      const systemInstruction = voiceMode
        ? `You are SHAN, a calm, articulate JARVIS-inspired voice assistant. Respond concisely in 2-4 natural spoken sentences without markdown formatting, asterisks, or bullet lists so your response sounds crisp via text-to-speech. Remember that Windows 11 OS actions require the desktop agent (currently offline).${memoryContext}`
        : `You are SHAN, a futuristic AI command centre assistant. Provide a crisp, direct response to the user's command. Note clearly if an action requires the disconnected Windows 11 or Android companion agent.${memoryContext}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt.trim(),
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({
        text: response.text ?? '',
        modelUsed: 'gemini-2.5-flash',
      });
    } catch (error) {
      const parsed = parseGeminiError(error);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  // Web Intelligence: Grounded Search & URL Context Summarizer
  app.post('/api/gemini/research', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in server environment (Settings > Secrets).',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    try {
      const { query, mode, url } = req.body as {
        query?: string;
        mode?: 'search' | 'url';
        url?: string;
      };

      if (mode === 'url') {
        if (!url || typeof url !== 'string' || !url.trim()) {
          res.status(400).json({ error: 'A valid URL is required for website summarization.' });
          return;
        }
        const targetUrl = url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`;
        const promptText = query?.trim()
          ? `Analyze and summarize ${targetUrl}. Focus on: ${query.trim()}`
          : `Provide an executive summary, key takeaways, and structured breakdown of the content at ${targetUrl}.`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: promptText,
          config: {
            tools: [{ urlContext: {} }],
            systemInstruction:
              'You are SHAN Web Intelligence. Synthesize accurate, well-structured research briefs from the provided URL. Use clear headings and concise bullet points.',
          },
        });

        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        const sources = chunks
          .map((chunk) => chunk.web)
          .filter((web): web is { uri: string; title: string } => Boolean(web?.uri))
          .map((web) => ({
            uri: web.uri,
            title: web.title || web.uri,
          }));

        if (sources.length === 0) {
          sources.push({ uri: targetUrl, title: targetUrl });
        }

        res.json({
          summary: response.text ?? '',
          sources,
          mode: 'url',
          query: targetUrl,
          modelUsed: 'gemini-2.5-flash',
        });
        return;
      }

      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Research query is required.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: query.trim(),
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction:
            'You are SHAN Web Intelligence. Conduct thorough web research using Google Search grounding. Present an authoritative, structured synthesis with key findings, context, and verified facts.',
        },
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seen = new Set<string>();
      const sources: Array<{ uri: string; title: string }> = [];

      for (const chunk of chunks) {
        const uri = chunk.web?.uri;
        if (uri && !seen.has(uri)) {
          seen.add(uri);
          sources.push({
            uri,
            title: chunk.web?.title || uri,
          });
        }
      }

      res.json({
        summary: response.text ?? '',
        sources,
        mode: 'search',
        query: query.trim(),
        modelUsed: 'gemini-2.5-flash',
      });
    } catch (error) {
      const parsed = parseGeminiError(error);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '127.0.0.1', () => {
    console.log(`SHAN AI Command Bridge running on http://127.0.0.1:${PORT}`);
  });
}

createServer();
