import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  ActivityCategory,
  ActivityEvent,
  AiProviderConfig,
  Conversation,
  DeviceNode,
  MemoryEntry,
  NotificationItem,
  PageId,
  ResearchRecord,
  SavedSource,
  ShanSettings,
  TaskItem,
  TaskRoutingRule,
} from '../types/shan';
import { HealthResponse, shanApi } from '../services/shanApi';

const STORAGE_KEYS = {
  settings: 'shan_ai_v1_settings',
  conversations: 'shan_ai_v1_conversations',
  providers: 'shan_ai_v1_providers',
  routing: 'shan_ai_v1_routing',
  tasks: 'shan_ai_v1_tasks',
  memories: 'shan_ai_v1_memories',
  devices: 'shan_ai_v1_devices',
  activity: 'shan_ai_v1_activity',
  research: 'shan_ai_v1_research',
  savedSources: 'shan_ai_v1_saved_sources',
  notifications: 'shan_ai_v1_notifications',
};

const DEFAULT_SETTINGS: ShanSettings = {
  userName: 'Commander',
  assistantPersona: 'balanced',
  defaultModel: 'qwen2.5:1.5b',
  thinkingLevel: 'MEDIUM',
  activationShortcut: 'CTRL + SPACE',
  shortcutEnabled: true,
  wakeWord: 'HEY SHAN',
  wakeWordEnabled: true,
  voiceName: '',
  speechSpeed: 1.0,
  autoSpeakResponses: true,
  glowIntensity: 'standard',
  compactDensity: false,
  reducedMotion: false,
  requireOsApproval: true,
  sessionAutoLockMinutes: 30,
  autoSaveMemories: true,
  injectApprovedMemories: true,
  desktopNotifications: true,
  soundEffects: false,
  fastApiBaseUrl: 'http://127.0.0.1:8765',
  windowsAgentWsUrl: 'ws://127.0.0.1:8765/agent',
};

const DEFAULT_PROVIDERS: AiProviderConfig[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    vendor: 'Google DeepMind',
    description: 'Optional cloud model. Configure GEMINI_API_KEY in backend/.env.',
    status: 'missing_key',
    endpoint: 'Google Gemini API',
    envKeyName: 'GEMINI_API_KEY',
    selectedModel: 'gemini-2.5-flash',
    availableModels: ['gemini-2.5-flash', 'gemini-2.5-flash-lite'],
    isLocal: false,
    enabled: true,
    notes: 'Optional provider; requires a Gemini API key and internet access.',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    vendor: 'OpenAI Platform',
    description: 'Optional cloud reasoning provider. Configure OPENAI_API_KEY in backend/.env.',
    status: 'adapter_ready',
    endpoint: 'https://api.openai.com/v1',
    envKeyName: 'OPENAI_API_KEY',
    selectedModel: 'gpt-4.1-mini',
    availableModels: ['gpt-4.1-mini', 'gpt-4.1'],
    isLocal: false,
    enabled: false,
    notes: 'Credentials belong strictly in backend environment variables (OPENAI_API_KEY).',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    vendor: 'Anthropic',
    description: 'Optional cloud analysis provider. Configure ANTHROPIC_API_KEY in backend/.env.',
    status: 'adapter_ready',
    endpoint: 'https://api.anthropic.com/v1',
    envKeyName: 'ANTHROPIC_API_KEY',
    selectedModel: 'claude-3-5-haiku-latest',
    availableModels: ['claude-3-5-haiku-latest', 'claude-sonnet-4-20250514'],
    isLocal: false,
    enabled: false,
    notes: 'Optional provider; credentials remain in the local backend environment.',
  },
  {
    id: 'ollama',
    name: 'Ollama & Local Models',
    vendor: 'Local Host Runtime',
    description: 'Private on-device inference via Ollama on your Windows 11 workstation.',
    status: 'disconnected',
    endpoint: 'http://127.0.0.1:11434',
    envKeyName: 'OLLAMA_HOST',
    selectedModel: 'qwen2.5:1.5b',
    availableModels: ['qwen2.5:1.5b', 'llama3.2:1b', 'qwen2.5:3b'],
    isLocal: true,
    enabled: true,
    notes: 'Local-first AI. Start Ollama and pull qwen2.5:1.5b to activate.',
  },
  {
    id: 'compatible',
    name: 'OpenAI-Compatible Gateway',
    vendor: 'vLLM / LM Studio / OpenRouter',
    description: 'Flexible endpoint adapter for custom self-hosted or enterprise inference clusters.',
    status: 'adapter_ready',
    endpoint: 'http://127.0.0.1:1234/v1',
    envKeyName: 'COMPATIBLE_API_KEY',
    selectedModel: 'custom-router-default',
    availableModels: ['custom-router-default', 'deepseek-chat', 'mixtral-8x22b'],
    isLocal: true,
    enabled: false,
    notes: 'Configure base URL here; store any bearer secret in FastAPI .env.',
  },
];

const DEFAULT_ROUTING: TaskRoutingRule[] = [
  {
    taskType: 'general_chat',
    label: 'General Conversation',
    description: 'Primary multi-turn reasoning and executive assistance.',
    providerId: 'ollama',
    model: 'qwen2.5:1.5b',
  },
  {
    taskType: 'web_research',
    label: 'Web Intelligence & Grounding',
    description: 'Live search synthesis and URL context analysis.',
    providerId: 'ollama',
    model: 'qwen2.5:1.5b',
  },
  {
    taskType: 'voice_fast',
    label: 'Voice & Quick Commands',
    description: 'Low-latency conversational replies for spoken playback.',
    providerId: 'ollama',
    model: 'qwen2.5:1.5b',
  },
  {
    taskType: 'code_automation',
    label: 'Code & Desktop Automation',
    description: 'Structured scripts and Phase 2 Windows 11 workflows.',
    providerId: 'ollama',
    model: 'qwen2.5:1.5b',
  },
];

const DEFAULT_TASKS: TaskItem[] = [];

const DEFAULT_MEMORIES: MemoryEntry[] = [];

const DEFAULT_DEVICES: DeviceNode[] = [];

const DEFAULT_ACTIVITY: ActivityEvent[] = [];

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly
  }
}

interface ShanContextValue {
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  health: HealthResponse | null;
  healthLoading: boolean;
  refreshHealth: () => Promise<void>;
  settings: ShanSettings;
  updateSettings: (patch: Partial<ShanSettings>) => void;
  resetSettings: () => void;
  conversations: Conversation[];
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  activeConversationId: string;
  setActiveConversationId: React.Dispatch<React.SetStateAction<string>>;
  providers: AiProviderConfig[];
  updateProvider: (id: AiProviderConfig['id'], patch: Partial<AiProviderConfig>) => void;
  routingRules: TaskRoutingRule[];
  updateRoutingRule: (taskType: string, patch: Partial<TaskRoutingRule>) => void;
  tasks: TaskItem[];
  addTask: (task: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt'>) => TaskItem;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  resolveApproval: (id: string, decision: 'approved' | 'rejected') => void;
  memories: MemoryEntry[];
  addMemory: (entry: Omit<MemoryEntry, 'id' | 'createdAt'>) => void;
  updateMemory: (id: string, patch: Partial<MemoryEntry>) => void;
  deleteMemory: (id: string) => void;
  devices: DeviceNode[];
  registerDevice: (device: Omit<DeviceNode, 'id' | 'pairingCode' | 'lastSeen' | 'status'>) => void;
  updateDevice: (id: string, patch: Partial<DeviceNode>) => void;
  removeDevice: (id: string) => void;
  activity: ActivityEvent[];
  logActivity: (
    category: ActivityCategory,
    title: string,
    detail: string,
    severity?: ActivityEvent['severity']
  ) => void;
  clearActivity: () => void;
  researchHistory: ResearchRecord[];
  addResearchRecord: (record: Omit<ResearchRecord, 'id' | 'createdAt'>) => void;
  savedSources: SavedSource[];
  toggleSaveSource: (source: { uri: string; title: string }, note?: string) => void;
  removeSavedSource: (id: string) => void;
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
  shortcutTriggeredAt: number;
}

const ShanContext = createContext<ShanContextValue | null>(null);

export const ShanProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(true);
  const [shortcutTriggeredAt, setShortcutTriggeredAt] = useState<number>(0);

  const [settings, setSettings] = useState<ShanSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadStorage<Partial<ShanSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const loaded = loadStorage<Conversation[]>(STORAGE_KEYS.conversations, []);
    if (loaded.length > 0) return loaded;
    return [
      {
        id: 'conv-initial',
        title: 'Command Centre Initialization',
        model: 'qwen2.5:1.5b',
        updatedAt: new Date().toISOString(),
        messages: [
          {
            id: 'msg-welcome',
            role: 'assistant',
            content:
              'Good day. I am SHAN. Core conversational intelligence, grounded web research, memory persistence, and task orchestration are online. Attach files or enter any instruction to begin.',
            timestamp: new Date().toISOString(),
            modelUsed: 'qwen2.5:1.5b',
          },
        ],
      },
    ];
  });

  const [activeConversationId, setActiveConversationId] = useState<string>(
    () => conversations[0]?.id || 'conv-initial'
  );

  const [providers, setProviders] = useState<AiProviderConfig[]>(() =>
    loadStorage(STORAGE_KEYS.providers, DEFAULT_PROVIDERS)
  );
  const [routingRules, setRoutingRules] = useState<TaskRoutingRule[]>(() =>
    loadStorage(STORAGE_KEYS.routing, DEFAULT_ROUTING)
  );
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    loadStorage(STORAGE_KEYS.tasks, DEFAULT_TASKS)
  );
  const [memories, setMemories] = useState<MemoryEntry[]>(() =>
    loadStorage(STORAGE_KEYS.memories, DEFAULT_MEMORIES)
  );
  const [devices, setDevices] = useState<DeviceNode[]>(() =>
    loadStorage(STORAGE_KEYS.devices, DEFAULT_DEVICES)
  );
  const [activity, setActivity] = useState<ActivityEvent[]>(() =>
    loadStorage(STORAGE_KEYS.activity, DEFAULT_ACTIVITY)
  );
  const [researchHistory, setResearchHistory] = useState<ResearchRecord[]>(() =>
    loadStorage(STORAGE_KEYS.research, [])
  );
  const [savedSources, setSavedSources] = useState<SavedSource[]>(() =>
    loadStorage(STORAGE_KEYS.savedSources, [])
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadStorage(STORAGE_KEYS.notifications, DEFAULT_NOTIFICATIONS)
  );

  useEffect(() => saveStorage(STORAGE_KEYS.settings, settings), [settings]);
  useEffect(() => saveStorage(STORAGE_KEYS.conversations, conversations), [conversations]);
  useEffect(() => saveStorage(STORAGE_KEYS.providers, providers), [providers]);
  useEffect(() => saveStorage(STORAGE_KEYS.routing, routingRules), [routingRules]);
  useEffect(() => saveStorage(STORAGE_KEYS.tasks, tasks), [tasks]);
  useEffect(() => saveStorage(STORAGE_KEYS.memories, memories), [memories]);
  useEffect(() => saveStorage(STORAGE_KEYS.devices, devices), [devices]);
  useEffect(() => saveStorage(STORAGE_KEYS.activity, activity), [activity]);
  useEffect(() => saveStorage(STORAGE_KEYS.research, researchHistory), [researchHistory]);
  useEffect(() => saveStorage(STORAGE_KEYS.savedSources, savedSources), [savedSources]);
  useEffect(() => saveStorage(STORAGE_KEYS.notifications, notifications), [notifications]);

  useEffect(() => { shanApi.setBaseUrl(settings.fastApiBaseUrl); }, [settings.fastApiBaseUrl]);

  const refreshHealth = useCallback(async () => {
    setHealthLoading(true);
    try {
      const data = await shanApi.getHealth();
      setHealth(data);
      setProviders((prev) =>
        prev.map((p) =>
          p.id === 'gemini'
            ? { ...p, status: data.geminiConfigured ? 'connected' : 'missing_key' }
            : p
        )
      );
    } catch {
      setHealth(null);
      setProviders((prev) =>
        prev.map((p) => (p.id === 'gemini' ? { ...p, status: 'disconnected' } : p))
      );
    } finally {
      setHealthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    const timer = window.setInterval(() => { void refreshHealth(); }, 15000);
    return () => window.clearInterval(timer);
  }, [refreshHealth]);

  const logActivity = useCallback(
    (
      category: ActivityCategory,
      title: string,
      detail: string,
      severity: ActivityEvent['severity'] = 'info'
    ) => {
      const event: ActivityEvent = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        title,
        detail,
        timestamp: new Date().toISOString(),
        severity,
        isSimulated: false,
      };
      setActivity((prev) => [event, ...prev].slice(0, 120));
    },
    []
  );

  // Global CTRL + SPACE shortcut listener
  useEffect(() => {
    if (!settings.shortcutEnabled) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        setActivePage('voice');
        setShortcutTriggeredAt(Date.now());
        logActivity(
          'assistant',
          'Activation Shortcut Triggered',
          `${settings.activationShortcut} activated Voice Assistant focus.`,
          'info'
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settings.shortcutEnabled, settings.activationShortcut, logActivity]);

  const updateSettings = useCallback((patch: Partial<ShanSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    logActivity('security', 'Settings Restored', 'All local preferences reset to defaults.', 'info');
  }, [logActivity]);

  const updateProvider = useCallback((id: AiProviderConfig['id'], patch: Partial<AiProviderConfig>) => {
    setProviders((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const updateRoutingRule = useCallback((taskType: string, patch: Partial<TaskRoutingRule>) => {
    setRoutingRules((prev) =>
      prev.map((rule) => (rule.taskType === taskType ? { ...rule, ...patch } : rule))
    );
  }, []);

  const addTask = useCallback(
    (task: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const created: TaskItem = {
        ...task,
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      };
      setTasks((prev) => [created, ...prev]);
      logActivity('task', `Task Queued: ${task.title}`, task.description, 'info');
      return created;
    },
    [logActivity]
  );

  const updateTask = useCallback((id: string, patch: Partial<TaskItem>) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t))
    );
  }, []);

  const resolveApproval = useCallback(
    (id: string, decision: 'approved' | 'rejected') => {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const isWindows = t.category === 'Windows Agent' || t.category === 'Automation';
          return {
            ...t,
            approvalStatus: decision,
            status: decision === 'rejected' ? 'failed' : isWindows ? 'pending' : 'completed',
            progress: decision === 'rejected' ? 0 : isWindows ? 10 : 100,
            output:
              decision === 'rejected'
                ? 'Permission denied by operator.'
                : isWindows
                  ? 'Approved by operator. Queued until Windows 11 Desktop Agent connects.'
                  : 'Approved and executed.',
            updatedAt: new Date().toISOString(),
          };
        })
      );
      logActivity(
        'approval',
        decision === 'approved' ? 'Permission Approved' : 'Permission Denied',
        `Operator ${decision} task request (${id}).`,
        decision === 'approved' ? 'success' : 'warning'
      );
    },
    [logActivity]
  );

  const addMemory = useCallback(
    (entry: Omit<MemoryEntry, 'id' | 'createdAt'>) => {
      const created: MemoryEntry = {
        ...entry,
        id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setMemories((prev) => [created, ...prev]);
      logActivity('assistant', 'Memory Stored', `Saved "${entry.title}" (${entry.category}).`, 'info');
      void shanApi.saveMemory({ content: `${entry.title}: ${entry.content}`, category: entry.category })
        .then((saved) => {
          setMemories((prev) => prev.map((item) =>
            item.id === created.id ? { ...item, id: `mem-${saved.id}` } : item
          ));
        })
        .catch(() => {
          // Browser copy remains available; backend persistence requires a configured API token.
        });
    },
    [logActivity]
  );

  const updateMemory = useCallback((id: string, patch: Partial<MemoryEntry>) => {
    setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const deleteMemory = useCallback(
    (id: string) => {
      setMemories((prev) => prev.filter((m) => m.id !== id));
      const backendId = Number(id.replace(/^mem-/, ''));
      if (Number.isInteger(backendId) && backendId > 0) {
        void shanApi.removeMemory(backendId).catch(() => undefined);
      }
      logActivity('assistant', 'Memory Removed', `Deleted memory entry ${id}.`, 'info');
    },
    [logActivity]
  );

  const registerDevice = useCallback(
    (device: Omit<DeviceNode, 'id' | 'pairingCode' | 'lastSeen' | 'status'>) => {
      const prefix = device.platform === 'windows11' ? 'W11' : 'AND';
      const code = `SHAN-${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
      const created: DeviceNode = {
        ...device,
        id: `dev-${Date.now()}`,
        pairingCode: code,
        lastSeen: null,
        status: 'disconnected',
      };
      setDevices((prev) => [created, ...prev]);
      logActivity(
        'connection',
        'Device Registered',
        `${device.name} (${device.platform}) registered with pairing token ${code}.`,
        'info'
      );
    },
    [logActivity]
  );

  const updateDevice = useCallback((id: string, patch: Partial<DeviceNode>) => {
    setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }, []);

  const removeDevice = useCallback(
    (id: string) => {
      setDevices((prev) => prev.filter((d) => d.id !== id));
      logActivity('connection', 'Device Unregistered', `Removed device node ${id}.`, 'warning');
    },
    [logActivity]
  );

  const clearActivity = useCallback(() => {
    setActivity([]);
  }, []);

  const addResearchRecord = useCallback(
    (record: Omit<ResearchRecord, 'id' | 'createdAt'>) => {
      const created: ResearchRecord = {
        ...record,
        id: `res-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setResearchHistory((prev) => [created, ...prev].slice(0, 40));
      logActivity(
        'assistant',
        'Web Intelligence Completed',
        `Synthesized ${record.mode === 'url' ? 'URL summary' : 'search research'} for "${record.query}".`,
        'success'
      );
    },
    [logActivity]
  );

  const toggleSaveSource = useCallback(
    (source: { uri: string; title: string }, note = '') => {
      setSavedSources((prev) => {
        const exists = prev.find((s) => s.uri === source.uri);
        if (exists) {
          return prev.filter((s) => s.uri !== source.uri);
        }
        return [
          {
            id: `src-${Date.now()}`,
            uri: source.uri,
            title: source.title,
            note,
            savedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    []
  );

  const removeSavedSource = useCallback((id: string) => {
    setSavedSources((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <ShanContext.Provider
      value={{
        activePage,
        setActivePage,
        sidebarCollapsed,
        setSidebarCollapsed,
        health,
        healthLoading,
        refreshHealth,
        settings,
        updateSettings,
        resetSettings,
        conversations,
        setConversations,
        activeConversationId,
        setActiveConversationId,
        providers,
        updateProvider,
        routingRules,
        updateRoutingRule,
        tasks,
        addTask,
        updateTask,
        resolveApproval,
        memories,
        addMemory,
        updateMemory,
        deleteMemory,
        devices,
        registerDevice,
        updateDevice,
        removeDevice,
        activity,
        logActivity,
        clearActivity,
        researchHistory,
        addResearchRecord,
        savedSources,
        toggleSaveSource,
        removeSavedSource,
        notifications,
        markNotificationRead,
        clearNotifications,
        shortcutTriggeredAt,
      }}
    >
      {children}
    </ShanContext.Provider>
  );
};

export function useShan() {
  const ctx = useContext(ShanContext);
  if (!ctx) throw new Error('useShan must be used inside ShanProvider');
  return ctx;
}
