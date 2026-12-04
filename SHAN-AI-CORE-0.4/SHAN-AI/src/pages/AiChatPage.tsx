import React, { useState, useRef, useEffect } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Plus,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { ChatAttachment, ChatMessage } from '../types/shan';
import { shanApi } from '../services/shanApi';
import { MarkdownText } from '../components/MarkdownText';

const CHAT_MODELS = [
  { id: 'qwen2.5:1.5b', label: 'Qwen 2.5 1.5B (Local · Recommended)', ready: true },
  { id: 'llama3.2:1b', label: 'Llama 3.2 1B (Local)', ready: true },
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Optional Cloud)', ready: true },
  { id: 'gpt-4.1-mini', label: 'OpenAI GPT-4.1 mini (Optional Cloud)', ready: true },
  { id: 'claude-3-5-haiku-latest', label: 'Claude Haiku (Optional Cloud)', ready: true },
];

export const AiChatPage: React.FC = () => {
  const {
    conversations,
    setConversations,
    activeConversationId,
    setActiveConversationId,
    settings,
    memories,
    addMemory,
    logActivity,
  } = useShan();

  const [searchTerm, setSearchTerm] = useState('');
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedMemoryId, setSavedMemoryId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const endOfChatRef = useRef<HTMLDivElement | null>(null);

  const activeConv =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  useEffect(() => {
    endOfChatRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, sending]);

  const filteredConversations = conversations.filter((conv) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      conv.title.toLowerCase().includes(q) ||
      conv.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  });

  const handleNewConversation = () => {
    const newId = `conv-${Date.now()}`;
    const newConv = {
      id: newId,
      title: 'New Command Thread',
      model: settings.defaultModel || 'qwen2.5:1.5b',
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: 'assistant' as const,
          content: 'New conversation thread ready. What would you like SHAN to work on?',
          timestamp: new Date().toISOString(),
          modelUsed: settings.defaultModel || 'qwen2.5:1.5b',
        },
      ],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newId);
    logActivity('assistant', 'New AI Chat Created', 'Initialized a fresh conversation thread.', 'info');
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fallback = {
          id: `conv-${Date.now()}`,
          title: 'New Command Thread',
          model: 'qwen2.5:1.5b',
          updatedAt: new Date().toISOString(),
          messages: [],
        };
        setActiveConversationId(fallback.id);
        return [fallback];
      }
      if (id === activeConversationId) {
        setActiveConversationId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleModelChange = (modelId: string) => {
    if (!activeConv) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConv.id ? { ...c, model: modelId } : c))
    );
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const processed: ChatAttachment[] = [];

    for (const file of files.slice(0, 4)) {
      const isImage = file.type.startsWith('image/');
      const isText =
        file.type.startsWith('text/') ||
        /\.(txt|md|json|csv|ts|tsx|js|py|html|css|log|yaml|yml)$/i.test(file.name);

      if (isImage) {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.readAsDataURL(file);
        });
        const base64 = dataUrl.split(',')[1] || '';
        processed.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: file.type || 'image/png',
          size: file.size,
          data: base64,
          isText: false,
        });
      } else if (isText) {
        const textContent = await file.text();
        processed.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: file.type || 'text/plain',
          size: file.size,
          data: textContent.slice(0, 32000),
          isText: true,
        });
      }
    }

    setAttachments((prev) => [...prev, ...processed]);
    e.target.value = '';
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeConv || sending) return;
    if (!input.trim() && attachments.length === 0) return;


    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    };

    const updatedTitle =
      activeConv.messages.length <= 1 && userMsg.content
        ? userMsg.content.slice(0, 44)
        : activeConv.title;

    const nextMessages = [...activeConv.messages, userMsg];

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id
          ? {
              ...c,
              title: updatedTitle,
              updatedAt: new Date().toISOString(),
              messages: nextMessages,
            }
          : c
      )
    );

    setInput('');
    setAttachments([]);
    setSending(true);

    try {
      const approvedMemories = settings.injectApprovedMemories
        ? memories.filter((m) => m.approved).map((m) => `${m.title}: ${m.content}`)
        : [];

      const response = await shanApi.sendChat({
        model: activeConv.model,
        thinkingLevel: settings.thinkingLevel,
        memories: approvedMemories,
        messages: nextMessages.slice(-14).map((m) => ({
          role: m.role,
          content: m.content,
          attachments: m.attachments,
        })),
      });

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: response.text,
        timestamp: new Date().toISOString(),
        modelUsed: response.modelUsed,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? { ...c, updatedAt: new Date().toISOString(), messages: [...nextMessages, assistantMsg] }
            : c
        )
      );
      logActivity(
        'assistant',
        'AI Chat Response Generated',
        `Model ${response.modelUsed} replied in "${updatedTitle}".`,
        'success'
      );
    } catch (err) {
      const errorText = err instanceof Error ? err.message : 'Failed to generate response.';
      const errMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: errorText,
        timestamp: new Date().toISOString(),
        error: true,
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id ? { ...c, messages: [...nextMessages, errMsg] } : c
        )
      );
      logActivity('assistant', 'AI Chat Error', errorText, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handlePinToMemory = (msg: ChatMessage) => {
    addMemory({
      title: `Chat Insight (${new Date(msg.timestamp).toLocaleDateString()})`,
      content: msg.content.slice(0, 320),
      category: 'approved',
      approved: true,
      source: activeConv?.title || 'AI Chat',
    });
    setSavedMemoryId(msg.id);
    setTimeout(() => setSavedMemoryId(null), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-8.5rem)] min-h-[560px]">
      {/* Conversation History Sidebar */}
      <aside className="lg:col-span-4 xl:col-span-3 shan-surface rounded-2xl p-4 flex flex-col min-h-0">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <h2 className="font-display text-sm font-semibold text-white">Conversations</h2>
          <button
            type="button"
            onClick={handleNewConversation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/15 text-cyan-200 border border-cyan-400/30 hover:bg-cyan-500/25 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
        </div>

        <div className="relative my-3">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search conversations..."
            className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {filteredConversations.map((conv) => {
            const isSelected = conv.id === activeConv?.id;
            return (
              <div
                key={conv.id}
                className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-colors ${
                  isSelected
                    ? 'bg-cyan-500/12 border-cyan-400/35 text-white'
                    : 'bg-transparent border-transparent hover:bg-slate-900/60 text-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveConversationId(conv.id)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="text-xs font-medium truncate">{conv.title}</div>
                  <div className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                    {conv.messages.length} msgs · {conv.model}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteConversation(conv.id)}
                  aria-label={`Delete ${conv.title}`}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-500 hover:text-rose-400 transition-opacity cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Active Chat Workspace */}
      <section className="lg:col-span-8 xl:col-span-9 shan-surface rounded-2xl flex flex-col min-h-0">
        {/* Toolbar */}
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-semibold text-white truncate">
              {activeConv?.title || 'AI Chat'}
            </h2>
            <p className="text-xs text-slate-400">
              {settings.injectApprovedMemories
                ? `${memories.filter((m) => m.approved).length} approved memories active`
                : 'Memory injection disabled'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="chat-model-select" className="text-xs text-slate-400 hidden sm:inline">
              Model
            </label>
            <select
              id="chat-model-select"
              value={activeConv?.model || 'qwen2.5:1.5b'}
              onChange={(e) => handleModelChange(e.target.value)}
              className="h-9 px-3 rounded-lg bg-[#040814] border border-cyan-500/25 text-xs text-cyan-100 focus:outline-none focus:border-cyan-400"
            >
              {CHAT_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeConv?.messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 border ${
                    isUser
                      ? 'bg-cyan-500/12 border-cyan-400/30 text-slate-100'
                      : msg.error
                        ? 'bg-rose-950/35 border-rose-500/35 text-rose-200'
                        : 'bg-[#070d1d]/90 border-slate-800 text-slate-200'
                  }`}
                >
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2.5">
                      {msg.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-xs text-cyan-200"
                        >
                          {att.isText ? (
                            <FileText className="w-3.5 h-3.5" />
                          ) : (
                            <ImageIcon className="w-3.5 h-3.5" />
                          )}
                          <span className="truncate max-w-[160px]">{att.name}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {isUser ? (
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  ) : (
                    <MarkdownText content={msg.content} />
                  )}

                  <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between gap-4 text-[11px] text-slate-500 font-mono">
                    <span>
                      {isUser ? settings.userName : msg.modelUsed || 'SHAN'} ·{' '}
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {!isUser && !msg.error && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handlePinToMemory(msg)}
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                        >
                          {savedMemoryId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Saved</span>
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="w-3 h-3" />
                              <span>Save Memory</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex items-start">
              <div className="rounded-2xl px-4 py-3 bg-[#070d1d]/90 border border-cyan-500/25 text-xs font-mono text-cyan-300">
                SHAN is synthesizing a response...
              </div>
            </div>
          )}
          <div ref={endOfChatRef} />
        </div>

        {/* Input Composer */}
        <form onSubmit={handleSend} className="p-4 border-t border-slate-800/80 space-y-2.5">
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-cyan-500/30 text-xs text-cyan-200"
                >
                  {att.isText ? (
                    <FileText className="w-3.5 h-3.5" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5" />
                  )}
                  <span className="max-w-[180px] truncate">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                    aria-label={`Remove ${att.name}`}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-end gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.txt,.md,.json,.csv,.ts,.tsx,.js,.py,.html,.css,.log"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach file"
              title="Attach image or text/code file"
              className="h-11 w-11 shrink-0 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Message SHAN... (Enter to send, Shift+Enter for new line)"
              className="flex-1 min-h-[44px] max-h-36 py-2.5 px-4 rounded-xl bg-[#040814] border border-cyan-500/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 resize-y"
            />

            <button
              type="submit"
              disabled={sending || (!input.trim() && attachments.length === 0)}
              className="h-11 px-5 rounded-xl bg-cyan-500 text-slate-950 font-medium text-sm hover:bg-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
