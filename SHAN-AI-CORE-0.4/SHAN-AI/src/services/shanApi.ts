import { ChatAttachment } from '../types/shan';

export interface HealthResponse {
  status: string;
  service: string;
  geminiConfigured: boolean;
  activeModel: string;
  supportedModels: string[];
  architecture: string;
  timestamp: string;
}

export interface ChatResponse {
  text: string;
  modelUsed: string;
  usage?: Record<string, unknown> | null;
}

export interface ResearchResponse {
  summary: string;
  sources: Array<{ uri: string; title: string }>;
  mode: 'search' | 'url';
  query: string;
  modelUsed: string;
}

export interface SystemSnapshot {
  os?: string;
  computer?: string;
  cpu_percent?: number;
  ram?: { total_gb: number; used_gb?: number; used_percent: number };
  disk?: { total_gb?: number; used_gb?: number; free_gb?: number };
  processes?: Array<{ name: string; pid: number; memory_mb?: number | null }>;
  monitoring_scope?: string;
}

export interface AgentDispatchResult {
  executed: boolean;
  reason: string;
  requiresAgent: 'windows11' | 'android' | 'fastapi';
  queuedCommand: string;
}

export class ShanBackendClient {
  private baseUrl: string;
  private token = '';

  constructor(baseUrl = 'http://127.0.0.1:8765') {
    this.baseUrl = baseUrl;
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('shan_api_token') || '';
    }
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/+$/, '');
  }

  setToken(token: string) {
    this.token = token.trim();
    if (typeof window !== 'undefined') {
      if (this.token) localStorage.setItem('shan_api_token', this.token);
      else localStorage.removeItem('shan_api_token');
    }
  }

  private resolveUrl(path: string): string {
    return `${this.baseUrl}${path}`;
  }

  private headers(json = true): HeadersInit {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (this.token) headers['X-SHAN-TOKEN'] = this.token;
    return headers;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(this.headers());
    new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    const response = await fetch(this.resolveUrl(path), {
      ...init,
      headers,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data?.detail || data?.error || `Request failed (${response.status})`;
      if (response.status === 401) {
        throw new Error('SHAN API token is missing or incorrect. Add the token in Settings > Device Connections.');
      }
      throw new Error(detail);
    }
    return data as T;
  }

  async getHealth(): Promise<HealthResponse> {
    const response = await fetch(this.resolveUrl('/health'));
    if (!response.ok) throw new Error(`Health check failed (${response.status})`);
    const data = await response.json();
    return {
      status: data.status || 'offline',
      service: data.name || 'SHAN AI Core',
      geminiConfigured: false,
      activeModel: data.default_provider || 'auto',
      supportedModels: ['qwen2.5:1.5b', 'gpt-4.1-mini', 'gemini-2.5-flash', 'claude-3-5-haiku-latest'],
      architecture: 'React dashboard + authenticated local FastAPI core',
      timestamp: new Date().toISOString(),
    };
  }


  async saveMemory(payload: { content: string; category: string }): Promise<{ id: number; content: string; category: string }> {
    return this.request<{ id: number; content: string; category: string }>('/v1/memory', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async removeMemory(id: number): Promise<void> {
    await this.request(`/v1/memory/${id}`, { method: 'DELETE' });
  }

  async getSystemSnapshot(): Promise<SystemSnapshot> {
    return this.request('/v1/system/snapshot');
  }

  async getProviders(): Promise<Array<{ id: string; configured: boolean; available: boolean | null; model: string }>> {
    const data = await this.request<{ providers: Array<{ id: string; configured: boolean; available: boolean | null; model: string }> }>('/v1/providers');
    return data.providers;
  }

  async sendChat(payload: {
    model: string;
    messages: Array<{
      role: 'user' | 'assistant';
      content: string;
      attachments?: ChatAttachment[];
    }>;
    systemInstruction?: string;
    thinkingLevel?: string;
    memories?: string[];
  }): Promise<ChatResponse> {
    if (payload.messages.some((message) => message.attachments?.length)) {
      throw new Error('File and image attachments are not yet connected to the local SHAN Core.');
    }
    const provider = this.providerFromModel(payload.model);
    const data = await this.request<{ response: string; provider: string; model: string }>('/v1/chat', {
      method: 'POST',
      body: JSON.stringify({
        messages: payload.messages,
        provider,
        memories: payload.memories || [],
      }),
    });
    return { text: data.response, modelUsed: `${data.provider} · ${data.model}` };
  }

  async sendCommand(payload: {
    prompt: string;
    memories?: string[];
    voiceMode?: boolean;
  }): Promise<{ text: string; modelUsed: string }> {
    const data = await this.request<{ response: string; provider: string; model: string }>('/v1/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: payload.voiceMode
          ? `Reply naturally and concisely for spoken playback. ${payload.prompt}`
          : payload.prompt,
        memories: payload.memories || [],
        provider: 'auto',
      }),
    });
    return { text: data.response, modelUsed: `${data.provider} · ${data.model}` };
  }

  async runResearch(payload: {
    query: string;
    mode: 'search' | 'url';
    url?: string;
  }): Promise<ResearchResponse> {
    return this.request<ResearchResponse>('/v1/research', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  private providerFromModel(model: string): string {
    const id = model.toLowerCase();
    if (id.startsWith('gpt-')) return 'openai';
    if (id.startsWith('claude-')) return 'anthropic';
    if (id.startsWith('gemini-')) return 'gemini';
    if (id.includes('deepseek-chat') || id.includes('mixtral') || id.includes('custom-router')) return 'compatible';
    if (id.includes('llama') || id.includes('qwen') || id.includes('mistral') || id.includes('deepseek')) return 'local';
    return 'auto';
  }

  async dispatchAgentAction(
    platform: 'windows11' | 'android',
    actionLabel: string
  ): Promise<AgentDispatchResult> {
    return {
      executed: false,
      reason: platform === 'windows11'
        ? 'The native Windows automation agent is not connected yet. No computer action was executed.'
        : 'The Android companion is not paired yet. No remote action was executed.',
      requiresAgent: platform,
      queuedCommand: actionLabel,
    };
  }
}

export const shanApi = new ShanBackendClient();
