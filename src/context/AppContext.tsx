import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import type { AppState, AppAction, Message, Chat } from '../types';
import { DEFAULT_ASSISTANT_CHARACTER } from '../services/defaultCharacter';
import {
  getAllModels,
  getAllCharacters,
  getAllChats,
  getMessagesForChat,
  saveChat,
  saveCharacter,
} from '../services/db';

// ─── Initial State ─────────────────────────────────────────────────────────────
const initialState: AppState = {
  activeModelId: null,
  activeCharacterId: 'default-assistant',
  activeChatId: null,
  sidebarOpen: true,
  activeView: 'chat',
  models: [],
  characters: [DEFAULT_ASSISTANT_CHARACTER],
  chats: [],
  messages: [],
  isStreaming: false,
  streamingMessageId: null,
};

// ─── Reducer ──────────────────────────────────────────────────────────────────
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_MODELS':
      return { ...state, models: action.payload };
    case 'ADD_MODEL':
      return { ...state, models: [...state.models, action.payload] };
    case 'UPDATE_MODEL':
      return {
        ...state,
        models: state.models.map((m) =>
          m.id === action.payload.id ? action.payload : m
        ),
      };
    case 'DELETE_MODEL':
      return {
        ...state,
        models: state.models.filter((m) => m.id !== action.payload),
        activeModelId:
          state.activeModelId === action.payload ? null : state.activeModelId,
      };
    case 'SET_ACTIVE_MODEL':
      return { ...state, activeModelId: action.payload };

    case 'SET_CHARACTERS':
      return {
        ...state,
        characters: [DEFAULT_ASSISTANT_CHARACTER, ...action.payload.filter((c) => c.id !== 'default-assistant')],
      };
    case 'ADD_CHARACTER':
      return { ...state, characters: [...state.characters, action.payload] };
    case 'UPDATE_CHARACTER':
      return {
        ...state,
        characters: state.characters.map((c) =>
          c.id === action.payload.id ? action.payload : c
        ),
      };
    case 'DELETE_CHARACTER':
      return {
        ...state,
        characters: state.characters.filter((c) => c.id !== action.payload),
        activeCharacterId:
          state.activeCharacterId === action.payload
            ? 'default-assistant'
            : state.activeCharacterId,
      };
    case 'SET_ACTIVE_CHARACTER':
      return { ...state, activeCharacterId: action.payload };

    case 'SET_CHATS':
      return { ...state, chats: action.payload };
    case 'ADD_CHAT':
      return { ...state, chats: [action.payload, ...state.chats] };
    case 'UPDATE_CHAT':
      return {
        ...state,
        chats: state.chats.map((c) =>
          c.id === action.payload.id ? { ...c, ...action.payload } : c
        ),
      };
    case 'DELETE_CHAT':
      return {
        ...state,
        chats: state.chats.filter((c) => c.id !== action.payload),
        activeChatId:
          state.activeChatId === action.payload ? null : state.activeChatId,
        messages:
          state.activeChatId === action.payload ? [] : state.messages,
      };
    case 'SET_ACTIVE_CHAT':
      return { ...state, activeChatId: action.payload };

    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'ADD_MESSAGE':
      return { ...state, messages: [...state.messages, action.payload] };
    case 'UPDATE_MESSAGE':
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === action.payload.id ? { ...m, ...action.payload } : m
        ),
      };

    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };
    case 'SET_SIDEBAR':
      return { ...state, sidebarOpen: action.payload };
    case 'SET_VIEW':
      return { ...state, activeView: action.payload };
    case 'SET_STREAMING':
      return {
        ...state,
        isStreaming: action.payload.streaming,
        streamingMessageId: action.payload.messageId,
      };

    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────
interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  loadChat: (chatId: string) => Promise<void>;
  createNewChat: (characterId: string, modelId: string) => Promise<Chat>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Bootstrap: load all data from IndexedDB on mount
  useEffect(() => {
    async function bootstrap() {
      const [models, characters, chats] = await Promise.all([
        getAllModels(),
        getAllCharacters(),
        getAllChats(),
      ]);

      if (models.length > 0) {
        dispatch({ type: 'SET_MODELS', payload: models });
        dispatch({ type: 'SET_ACTIVE_MODEL', payload: models[0].id });
      }

      dispatch({ type: 'SET_CHARACTERS', payload: characters });

      if (characters.length > 0 && characters[0].id !== 'default-assistant') {
        dispatch({ type: 'SET_ACTIVE_CHARACTER', payload: characters[0].id });
      }

      dispatch({ type: 'SET_CHATS', payload: chats });

      // Ensure default character is in DB
      try {
        await saveCharacter(DEFAULT_ASSISTANT_CHARACTER);
      } catch {
        // Already exists
      }
    }
    bootstrap();
  }, []);

  const loadChat = useCallback(async (chatId: string) => {
    const messages = await getMessagesForChat(chatId);
    dispatch({ type: 'SET_MESSAGES', payload: messages });
    dispatch({ type: 'SET_ACTIVE_CHAT', payload: chatId });

    const chat = state.chats.find((c) => c.id === chatId);
    if (chat) {
      dispatch({ type: 'SET_ACTIVE_CHARACTER', payload: chat.characterId });
      if (chat.modelId) {
        dispatch({ type: 'SET_ACTIVE_MODEL', payload: chat.modelId });
      }
    }
  }, [state.chats]);

  const createNewChat = useCallback(
    async (characterId: string, modelId: string): Promise<Chat> => {
      const character = state.characters.find((c) => c.id === characterId);
      const now = Date.now();
      const chat: Chat = {
        id: crypto.randomUUID(),
        characterId,
        modelId,
        title: character ? `Chat with ${character.name}` : 'New Chat',
        createdAt: now,
        updatedAt: now,
        messageCount: 0,
      };
      await saveChat(chat);
      dispatch({ type: 'ADD_CHAT', payload: chat });

      // If character has a first message, add it
      const firstMsg: Message | null =
        character?.firstMessage
          ? {
              id: crypto.randomUUID(),
              chatId: chat.id,
              role: 'assistant',
              content: character.firstMessage,
              createdAt: now + 1,
              streaming: false,
            }
          : null;

      if (firstMsg) {
        const { saveMessage } = await import('../services/db');
        await saveMessage(firstMsg);
        dispatch({ type: 'SET_MESSAGES', payload: [firstMsg] });
      } else {
        dispatch({ type: 'SET_MESSAGES', payload: [] });
      }

      dispatch({ type: 'SET_ACTIVE_CHAT', payload: chat.id });
      dispatch({ type: 'SET_ACTIVE_CHARACTER', payload: characterId });
      return chat;
    },
    [state.characters]
  );

  return (
    <AppContext.Provider value={{ state, dispatch, loadChat, createNewChat }}>
      {children}
    </AppContext.Provider>
  );
}
