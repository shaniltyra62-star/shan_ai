export type PageId =
  | 'overview'
  | 'chat'
  | 'voice'
  | 'brain'
  | 'control'
  | 'web'
  | 'tasks'
  | 'memory'
  | 'devices'
  | 'activity'
  | 'settings';

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  data: string;
  isText: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelUsed?: string;
  attachments?: ChatAttachment[];
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  model: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type ProviderId = 'gemini' | 'openai' | 'anthropic' | 'ollama' | 'compatible';

export interface AiProviderConfig {
  id: ProviderId;
  name: string;
  vendor: string;
  description: string;
  status: 'connected' | 'adapter_ready' | 'disconnected' | 'missing_key';
  endpoint: string;
  envKeyName: string;
  selectedModel: string;
  availableModels: string[];
  isLocal: boolean;
  enabled: boolean;
  notes: string;
}

export interface TaskRoutingRule {
  taskType: string;
  label: string;
  description: string;
  providerId: ProviderId;
  model: string;
}

export type TaskStatus = 'running' | 'pending' | 'completed' | 'failed';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  category: 'AI Synthesis' | 'Web Research' | 'Windows Agent' | 'Android Bridge' | 'Automation';
  status: TaskStatus;
  progress: number;
  createdAt: string;
  updatedAt: string;
  requiresApproval?: boolean;
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  isSimulated?: boolean;
  targetDevice?: string;
  output?: string;
}

export type MemoryCategory = 'conversation' | 'preference' | 'approved';

export interface MemoryEntry {
  id: string;
  title: string;
  content: string;
  category: MemoryCategory;
  approved: boolean;
  source: string;
  createdAt: string;
  isSimulated?: boolean;
}

export type DevicePlatform = 'windows11' | 'android';

export interface DeviceNode {
  id: string;
  name: string;
  platform: DevicePlatform;
  osVersion: string;
  status: 'disconnected' | 'pairing';
  agentVersion: string;
  ipHint: string;
  pairingCode: string;
  capabilities: string[];
  lastSeen: string | null;
  remoteSessionActive: boolean;
  clipboardSync: boolean;
  fileAccess: boolean;
  isSimulated?: boolean;
}

export type ActivityCategory = 'assistant' | 'task' | 'connection' | 'security' | 'approval';

export interface ActivityEvent {
  id: string;
  category: ActivityCategory;
  title: string;
  detail: string;
  timestamp: string;
  severity: 'info' | 'success' | 'warning' | 'error';
  isSimulated?: boolean;
}

export interface ResearchSource {
  uri: string;
  title: string;
}

export interface ResearchRecord {
  id: string;
  mode: 'search' | 'url';
  query: string;
  summary: string;
  sources: ResearchSource[];
  createdAt: string;
  modelUsed: string;
}

export interface SavedSource {
  id: string;
  uri: string;
  title: string;
  note: string;
  savedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'info' | 'warning' | 'action';
  read: boolean;
}

export interface ShanSettings {
  userName: string;
  assistantPersona: 'balanced' | 'concise' | 'analytical';
  defaultModel: string;
  thinkingLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  activationShortcut: string;
  shortcutEnabled: boolean;
  wakeWord: string;
  wakeWordEnabled: boolean;
  voiceName: string;
  speechSpeed: number;
  autoSpeakResponses: boolean;
  glowIntensity: 'subtle' | 'standard' | 'vivid';
  compactDensity: boolean;
  reducedMotion: boolean;
  requireOsApproval: boolean;
  sessionAutoLockMinutes: number;
  autoSaveMemories: boolean;
  injectApprovedMemories: boolean;
  desktopNotifications: boolean;
  soundEffects: boolean;
  fastApiBaseUrl: string;
  windowsAgentWsUrl: string;
}
