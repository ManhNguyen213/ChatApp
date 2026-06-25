// Core application types

export type ModelProvider = 'openai' | 'gemini';

export interface Model {
  id: string;
  name: string;
  provider: ModelProvider;
  // OpenAI-compatible
  apiKey: string;
  baseUrl?: string;
  modelName?: string;
  // Gemini
  geminiModel?: string;
  createdAt: number;

  // Advanced model settings
  temperature?: number;
  topP?: number;
  topK?: number;
  minP?: number;
  repetitionPenalty?: number;
  presencePenalty?: number;
  frequencyPenalty?: number;
  maxContext?: number;
  maxTokens?: number;
  jailbreakPrompt?: string;
  mainPrompt?: string;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  personality: string;
  scenario: string;
  firstMessage: string;
  systemPrompt: string;
  avatarDataUrl?: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  chatId: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  streaming?: boolean;
}

export interface Chat {
  id: string;
  characterId: string;
  modelId: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
  memory?: string;
}

export interface AppState {
  activeModelId: string | null;
  activeCharacterId: string | null;
  activeChatId: string | null;
  sidebarOpen: boolean;
  activeView: 'chat' | 'models' | 'characters' | 'settings';
  models: Model[];
  characters: Character[];
  chats: Chat[];
  messages: Message[];
  isStreaming: boolean;
  streamingMessageId: string | null;
}

export type AppAction =
  | { type: 'SET_MODELS'; payload: Model[] }
  | { type: 'ADD_MODEL'; payload: Model }
  | { type: 'UPDATE_MODEL'; payload: Model }
  | { type: 'DELETE_MODEL'; payload: string }
  | { type: 'SET_ACTIVE_MODEL'; payload: string | null }
  | { type: 'SET_CHARACTERS'; payload: Character[] }
  | { type: 'ADD_CHARACTER'; payload: Character }
  | { type: 'UPDATE_CHARACTER'; payload: Character }
  | { type: 'DELETE_CHARACTER'; payload: string }
  | { type: 'SET_ACTIVE_CHARACTER'; payload: string | null }
  | { type: 'SET_CHATS'; payload: Chat[] }
  | { type: 'ADD_CHAT'; payload: Chat }
  | { type: 'UPDATE_CHAT'; payload: Partial<Chat> & { id: string } }
  | { type: 'DELETE_CHAT'; payload: string }
  | { type: 'SET_ACTIVE_CHAT'; payload: string | null }
  | { type: 'SET_MESSAGES'; payload: Message[] }
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'UPDATE_MESSAGE'; payload: Partial<Message> & { id: string } }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'SET_SIDEBAR'; payload: boolean }
  | { type: 'SET_VIEW'; payload: AppState['activeView'] }
  | { type: 'SET_STREAMING'; payload: { streaming: boolean; messageId: string | null } };
