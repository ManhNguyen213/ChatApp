import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send, Square, AlertCircle, ChevronDown, Cpu, Brain
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { streamChatCompletion } from '../services/llmService';
import { saveMessage, updateMessageContent, saveChat } from '../services/db';
import type { Message } from '../types';
import MessageBubble from './MessageBubble';

export default function ChatCanvas() {
  const { state, dispatch, createNewChat } = useApp();
  const [inputText, setInputText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const activeModel = state.models.find((m) => m.id === state.activeModelId);
  const activeCharacter = state.characters.find((c) => c.id === state.activeCharacterId);
  const activeChat = state.chats.find((c) => c.id === state.activeChatId);

  const chatCharacter = activeChat
    ? state.characters.find((c) => c.id === activeChat.characterId)
    : activeCharacter;

  const chatModel = activeModel;

  const [showMemoryEdit, setShowMemoryEdit] = useState(false);
  const [memoryInput, setMemoryInput] = useState('');

  // Sync memoryInput when activeChat changes or when showMemoryEdit toggles
  useEffect(() => {
    if (activeChat) {
      setMemoryInput(activeChat.memory ?? '');
    } else {
      setMemoryInput('');
    }
  }, [activeChat, showMemoryEdit]);

  const handleSaveMemory = async () => {
    if (!activeChat) return;
    const updatedChat = {
      id: activeChat.id,
      memory: memoryInput,
    };
    await saveChat({ ...state.chats.find((c) => c.id === activeChat.id)!, ...updatedChat });
    dispatch({ type: 'UPDATE_CHAT', payload: updatedChat });
    setShowMemoryEdit(false);
  };

  // Auto-scroll to bottom
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' });
  }, []);

  useEffect(() => {
    scrollToBottom('instant');
  }, [state.activeChatId, scrollToBottom]);

  useEffect(() => {
    scrollToBottom();
  }, [state.messages, scrollToBottom]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [inputText]);

  const handleSend = async () => {
    const content = inputText.trim();
    if (!content || state.isStreaming) return;

    const targetModel = chatModel || activeModel;
    const targetCharacter = chatCharacter || activeCharacter;

    if (!targetModel) {
      setError('Please configure and select an AI model first.');
      return;
    }
    if (!targetCharacter) {
      setError('Please select a character first.');
      return;
    }

    setError(null);
    setInputText('');

    // Create chat if needed
    let chatId = state.activeChatId;
    if (!chatId) {
      const chat = await createNewChat(targetCharacter.id, targetModel.id);
      chatId = chat.id;
    }

    const now = Date.now();

    // Save user message
    const userMessage: Message = {
      id: crypto.randomUUID(),
      chatId,
      role: 'user',
      content,
      createdAt: now,
    };
    await saveMessage(userMessage);
    dispatch({ type: 'ADD_MESSAGE', payload: userMessage });

    // Create assistant placeholder
    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      chatId,
      role: 'assistant',
      content: '',
      createdAt: now + 1,
      streaming: true,
    };
    await saveMessage(assistantMessage);
    dispatch({ type: 'ADD_MESSAGE', payload: assistantMessage });
    dispatch({ type: 'SET_STREAMING', payload: { streaming: true, messageId: assistantMessage.id } });

    // Stream the response
    abortControllerRef.current = new AbortController();
    let accumulatedContent = '';

    try {
      const historyMessages = state.messages.filter(
        (m) => m.chatId === chatId && m.role !== 'system'
      );

      if (!targetModel || !targetCharacter) return;

      const stream = streamChatCompletion(
        targetModel,
        targetCharacter,
        historyMessages,
        content,
        activeChat?.memory,
        abortControllerRef.current.signal
      );

      for await (const token of stream) {
        accumulatedContent += token;
        dispatch({
          type: 'UPDATE_MESSAGE',
          payload: {
            id: assistantMessage.id,
            content: accumulatedContent,
            streaming: true,
          },
        });
      }

      // Finalize
      await updateMessageContent(assistantMessage.id, accumulatedContent, false);
      dispatch({
        type: 'UPDATE_MESSAGE',
        payload: {
          id: assistantMessage.id,
          content: accumulatedContent,
          streaming: false,
        },
      });

      // Update chat metadata
      const updatedChat = {
        id: chatId,
        modelId: targetModel.id,
        updatedAt: Date.now(),
        messageCount: (activeChat?.messageCount ?? 0) + 2,
        title:
          targetCharacter && activeChat?.title === `Chat with ${targetCharacter.name}` && content.length < 60
            ? content.slice(0, 50) + (content.length > 50 ? '…' : '')
            : activeChat?.title ?? `Chat with ${targetCharacter?.name ?? 'AI'}`,
      };
      await saveChat({ ...state.chats.find((c) => c.id === chatId)!, ...updatedChat });
      dispatch({ type: 'UPDATE_CHAT', payload: updatedChat });

    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        // User stopped streaming — finalize with what we have
        await updateMessageContent(assistantMessage.id, accumulatedContent || '[Stopped]', false);
        dispatch({
          type: 'UPDATE_MESSAGE',
          payload: { id: assistantMessage.id, content: accumulatedContent || '[Stopped]', streaming: false },
        });
      } else {
        const errMsg = err instanceof Error ? err.message : 'Unknown error occurred';
        setError(errMsg);
        dispatch({
          type: 'UPDATE_MESSAGE',
          payload: { id: assistantMessage.id, content: `❌ Error: ${errMsg}`, streaming: false },
        });
      }
    } finally {
      dispatch({ type: 'SET_STREAMING', payload: { streaming: false, messageId: null } });
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const canSend = inputText.trim().length > 0 && !state.isStreaming && !!activeModel;

  const scrollToBottomBtn = () => scrollToBottom('smooth');

  const handleSendInitial = async () => {
    if (!activeCharacter || !activeModel) return;
    await createNewChat(activeCharacter.id, activeModel.id);
  };


  if (!state.activeChatId) {
    return (
      <div className="flex-1 flex flex-col h-full bg-dark-900">
        {/* Top bar */}
        <div className="h-14 flex items-center px-6 border-b border-dark-600 bg-dark-800/50">
          <div className="flex items-center gap-3">
            {activeCharacter?.avatarDataUrl ? (
              <img src={activeCharacter.avatarDataUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-600 to-purple-600 flex items-center justify-center text-xs font-bold text-white">
                {activeCharacter?.name.charAt(0) ?? '?'}
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-dark-100">{activeCharacter?.name ?? 'Select a character'}</p>
              {activeModel && (
                <p className="text-xs text-dark-400">{activeModel.name}</p>
              )}
            </div>
          </div>
        </div>

        {/* Empty content */}
        <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8">
          <div className="relative">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-brand-600/20 to-purple-600/20 border border-brand-500/20 flex items-center justify-center">
              {activeCharacter?.avatarDataUrl ? (
                <img src={activeCharacter.avatarDataUrl} alt="" className="w-20 h-20 rounded-2xl object-cover" />
              ) : (
                <span className="text-4xl">
                  {activeCharacter?.name.charAt(0) ?? '🤖'}
                </span>
              )}
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center shadow-lg glow-brand-sm">
              <span className="text-xs font-bold text-white">✦</span>
            </div>
          </div>

          <div className="text-center">
            <h2 className="text-xl font-semibold text-white mb-2">
              {activeCharacter ? `Chat with ${activeCharacter.name}` : 'Select a Character'}
            </h2>
            <p className="text-dark-300 text-sm max-w-sm">
              {activeCharacter
                ? (activeCharacter.scenario || activeCharacter.description || 'Start a new conversation')
                : 'Choose a character from the sidebar to begin your conversation'}
            </p>
          </div>

          {!activeModel && (
            <div className="flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 px-4 py-2.5 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>Configure an AI model in the <strong>Models</strong> tab to start chatting</span>
            </div>
          )}

          {activeCharacter && activeModel && (
            <button
              onClick={() => handleSendInitial()}
              className="btn-primary flex items-center gap-2 px-6 py-3 text-base glow-brand"
            >
              ✦ Start New Chat
            </button>
          )}
        </div>

        {/* Input area */}
        <div className="p-4 border-t border-dark-600 bg-dark-800/50">
          <ChatInput
            value={inputText}
            onChange={setInputText}
            onSend={handleSend}
            onStop={handleStop}
            onKeyDown={handleKeyDown}
            canSend={canSend}
            isStreaming={state.isStreaming}
            textareaRef={textareaRef}
            activeModel={activeModel}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-dark-900 overflow-hidden">
      {/* Top bar */}
      <div className="h-14 flex items-center px-6 border-b border-dark-600 bg-dark-800/50 flex-shrink-0 gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {chatCharacter?.avatarDataUrl ? (
            <img src={chatCharacter.avatarDataUrl} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-600 to-purple-600 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
              {chatCharacter?.name.charAt(0) ?? '?'}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-dark-100 truncate">{activeChat?.title ?? chatCharacter?.name}</p>
            <p className="text-xs text-dark-400 truncate">
              {chatCharacter?.name}
              {chatModel && ` · ${chatModel.name}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setShowMemoryEdit(!showMemoryEdit)}
            className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
              showMemoryEdit 
                ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30' 
                : 'text-dark-400 hover:text-dark-200 hover:bg-dark-600'
            }`}
            title="Chat Memory / Context"
          >
            <Brain className="w-4 h-4" />
          </button>

          <button
            onClick={scrollToBottomBtn}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showMemoryEdit && activeChat && (
        <div className="bg-dark-800/85 border-b border-dark-600 p-4 space-y-3 animate-slide-down flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-brand-400">
              <Brain className="w-4 h-4" />
              <span className="text-sm font-semibold text-white">Chat Memory / Context</span>
            </div>
            <span className="text-xs text-dark-400">This memory is unique to this specific chat session.</span>
          </div>
          
          <textarea
            className="input-dark w-full h-24 text-sm leading-relaxed p-2.5 font-mono resize-y"
            placeholder="Describe the context of this specific chat session (e.g. 'We are currently in a cafe discussing our next mission. Char is feeling nostalgic. User is trying to cheer Char up.')."
            value={memoryInput}
            onChange={(e) => setMemoryInput(e.target.value)}
          />
          
          <div className="flex justify-end gap-2 text-xs">
            <button
              onClick={() => setShowMemoryEdit(false)}
              className="btn-ghost px-3 py-1.5 rounded-lg border border-dark-500 hover:bg-dark-600 transition-all text-dark-300"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveMemory}
              className="btn-primary px-3 py-1.5 rounded-lg glow-brand"
            >
              Save Memory
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-6 px-4 md:px-8 space-y-4">
        {state.messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-dark-400 text-sm">No messages yet. Say something!</p>
          </div>
        )}

        {state.messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isStreaming={state.isStreaming && state.streamingMessageId === msg.id}
            characterName={chatCharacter?.name}
            characterAvatar={chatCharacter?.avatarDataUrl}
          />
        ))}

        <div ref={messagesEndRef} className="h-4" />
      </div>

      {/* Error banner */}
      {error && (
        <div className="mx-4 mb-3 flex items-start gap-2 bg-red-900/30 border border-red-500/30 text-red-300 px-4 py-3 rounded-lg text-sm animate-fade-in">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Error</p>
            <p className="text-red-400 text-xs mt-0.5">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-300">✕</button>
        </div>
      )}

      {/* Input area */}
      <div className="p-4 border-t border-dark-600 bg-dark-800/30 flex-shrink-0">
        <ChatInput
          value={inputText}
          onChange={setInputText}
          onSend={handleSend}
          onStop={handleStop}
          onKeyDown={handleKeyDown}
          canSend={canSend}
          isStreaming={state.isStreaming}
          textareaRef={textareaRef}
          activeModel={chatModel}
        />
      </div>
    </div>
  );
}

// ─── Chat Input ────────────────────────────────────────────────────────────────
interface ChatInputProps {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  canSend: boolean;
  isStreaming: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement>;
  activeModel?: { name: string } | undefined;
}

function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  onKeyDown,
  canSend,
  isStreaming,
  textareaRef,
  activeModel,
}: ChatInputProps) {
  return (
    <div className="relative">
      <div className="glass-card flex items-end gap-3 p-3 focus-within:border-brand-500/60 transition-all duration-200">
        <textarea
          ref={textareaRef}
          className="flex-1 bg-transparent text-dark-100 placeholder:text-dark-400 text-sm resize-none focus:outline-none min-h-[40px] max-h-[160px] leading-relaxed"
          placeholder={activeModel ? 'Type a message… (Enter to send, Shift+Enter for newline)' : 'Configure an AI model first…'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={!activeModel}
          rows={1}
        />

        <div className="flex-shrink-0 flex items-center gap-2">
          {!activeModel && (
            <div className="flex items-center gap-1.5 text-dark-400 text-xs">
              <Cpu className="w-3.5 h-3.5" />
              <span>No model</span>
            </div>
          )}

          {isStreaming ? (
            <button
              onClick={onStop}
              className="w-9 h-9 rounded-xl bg-red-600 hover:bg-red-500 flex items-center justify-center text-white transition-all duration-200 active:scale-95 shadow-lg"
              title="Stop generation"
            >
              <Square className="w-4 h-4" fill="currentColor" />
            </button>
          ) : (
            <button
              onClick={onSend}
              disabled={!canSend}
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-white transition-all duration-200 active:scale-95 ${
                canSend
                  ? 'bg-brand-600 hover:bg-brand-500 shadow-lg shadow-brand-600/30 glow-brand-sm'
                  : 'bg-dark-600 cursor-not-allowed'
              }`}
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-dark-500 text-center mt-2">
        CharaChat stores all data locally. Your conversations never leave your device.
      </p>
    </div>
  );
}
