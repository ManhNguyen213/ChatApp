import React, { useState } from 'react';
import {
  MessageSquare, Users, Cpu, Plus, Trash2, ChevronLeft, ChevronRight,
  Settings, Sparkles
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { deleteChat } from '../services/db';
import type { Character } from '../types';
import { Avatar } from './CharacterManager';

type SidebarTab = 'chats' | 'characters';

interface SidebarProps {
  onNavigate: (view: 'chat' | 'models' | 'characters' | 'settings') => void;
}

function CharacterPill({ character, isActive, onClick }: {
  character: Character;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`sidebar-item w-full ${isActive ? 'active' : ''}`}
    >
      <Avatar character={character} size="sm" />
      <span className="flex-1 text-left truncate">{character.name}</span>
      {isActive && (
        <span className="w-1.5 h-1.5 rounded-full bg-brand-400 flex-shrink-0" />
      )}
    </button>
  );
}

export default function Sidebar({ onNavigate }: SidebarProps) {
  const { state, dispatch, loadChat, createNewChat } = useApp();
  const [activeTab, setActiveTab] = useState<SidebarTab>('chats');

  const activeModel = state.models.find((m) => m.id === state.activeModelId);
  const activeCharacter = state.characters.find((c) => c.id === state.activeCharacterId);

  const handleNewChat = async () => {
    const charId = state.activeCharacterId ?? state.characters[0]?.id;
    const modelId = state.activeModelId ?? state.models[0]?.id;
    if (!charId || !modelId) {
      dispatch({ type: 'SET_VIEW', payload: 'models' });
      onNavigate('models');
      return;
    }
    await createNewChat(charId, modelId);
    onNavigate('chat');
  };

  const handleDeleteChat = async (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    await deleteChat(chatId);
    dispatch({ type: 'DELETE_CHAT', payload: chatId });
  };

  const handleSelectChat = async (chatId: string) => {
    await loadChat(chatId);
    onNavigate('chat');
  };

  const handleSelectCharacter = (characterId: string) => {
    dispatch({ type: 'SET_ACTIVE_CHARACTER', payload: characterId });
    onNavigate('chat');
  };

  if (!state.sidebarOpen) {
    return (
      <div className="flex flex-col items-center py-4 gap-3 w-14 bg-dark-800 border-r border-dark-600 flex-shrink-0">
        <button
          onClick={() => dispatch({ type: 'SET_SIDEBAR', payload: true })}
          className="w-9 h-9 flex items-center justify-center rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-dark-600" />

        <button
          onClick={() => { onNavigate('chat'); }}
          className="w-9 h-9 flex items-center justify-center rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
          title="Chats"
        >
          <MessageSquare className="w-4 h-4" />
        </button>
        <button
          onClick={() => { onNavigate('characters'); }}
          className="w-9 h-9 flex items-center justify-center rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
          title="Characters"
        >
          <Users className="w-4 h-4" />
        </button>
        <button
          onClick={() => { onNavigate('models'); }}
          className="w-9 h-9 flex items-center justify-center rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
          title="Models"
        >
          <Cpu className="w-4 h-4" />
        </button>

        <div className="flex-1" />
        <button
          onClick={() => { onNavigate('settings'); }}
          className="w-9 h-9 flex items-center justify-center rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-72 bg-dark-800 border-r border-dark-600 flex flex-col flex-shrink-0 animate-slide-in">
      {/* App header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-dark-600">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-600 to-purple-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-white text-sm leading-tight">CharaChat</h1>
            <p className="text-xs text-dark-400 leading-tight">Local-First AI</p>
          </div>
        </div>
        <button
          onClick={() => dispatch({ type: 'SET_SIDEBAR', payload: false })}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Active model indicator */}
      <div className="px-4 py-2.5 border-b border-dark-600/50">
        <button
          onClick={() => onNavigate('models')}
          className="flex items-center gap-2 w-full text-left rounded-lg hover:bg-dark-700 px-2 py-1.5 transition-all duration-150 -mx-2"
        >
          <Cpu className="w-3.5 h-3.5 text-dark-400 flex-shrink-0" />
          <span className="text-xs text-dark-400 truncate">
            {activeModel ? activeModel.name : 'No model configured'}
          </span>
          {!activeModel && (
            <span className="ml-auto text-yellow-400 text-xs">⚠</span>
          )}
        </button>
      </div>

      {/* Tab switcher */}
      <div className="flex p-2 gap-1 border-b border-dark-600">
        <button
          onClick={() => setActiveTab('chats')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
            activeTab === 'chats'
              ? 'bg-dark-600 text-dark-100'
              : 'text-dark-400 hover:text-dark-200'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Chats
        </button>
        <button
          onClick={() => setActiveTab('characters')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
            activeTab === 'characters'
              ? 'bg-dark-600 text-dark-100'
              : 'text-dark-400 hover:text-dark-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Characters
        </button>
      </div>

      {/* New chat button */}
      <div className="px-3 py-2">
        <button
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-brand-600/15 border border-brand-500/30 text-brand-400 hover:bg-brand-600/25 hover:text-brand-300 text-sm font-medium transition-all duration-200"
        >
          <Plus className="w-4 h-4" />
          New Chat
          {activeCharacter && <span className="text-brand-500">with {activeCharacter.name}</span>}
        </button>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
        {activeTab === 'chats' && (
          <>
            {state.chats.length === 0 && (
              <div className="py-8 text-center">
                <MessageSquare className="w-8 h-8 text-dark-500 mx-auto mb-2" />
                <p className="text-xs text-dark-400">No chats yet</p>
              </div>
            )}
            {state.chats.map((chat) => {
              const character = state.characters.find((c) => c.id === chat.characterId);
              return (
                <div
                  key={chat.id}
                  onClick={() => handleSelectChat(chat.id)}
                  className={`sidebar-item pr-2 ${state.activeChatId === chat.id ? 'active' : ''}`}
                >
                  {character ? (
                    <Avatar character={character} size="sm" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-dark-600 flex items-center justify-center flex-shrink-0">
                      <MessageSquare className="w-3.5 h-3.5 text-dark-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-dark-200 truncate leading-tight">{chat.title}</p>
                    <p className="text-xs text-dark-500 mt-0.5">
                      {new Date(chat.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={(e) => handleDeleteChat(e, chat.id)}
                    className="w-6 h-6 flex items-center justify-center rounded-md text-dark-500 hover:text-red-400 hover:bg-red-600/10 transition-all opacity-0 group-hover:opacity-100"
                    style={{ opacity: state.activeChatId === chat.id ? 1 : undefined }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </>
        )}

        {activeTab === 'characters' && (
          <>
            {state.characters.map((character) => (
              <CharacterPill
                key={character.id}
                character={character}
                isActive={state.activeCharacterId === character.id}
                onClick={() => handleSelectCharacter(character.id)}
              />
            ))}
            <button
              onClick={() => onNavigate('characters')}
              className="sidebar-item w-full text-dark-400 hover:text-dark-200"
            >
              <div className="w-8 h-8 rounded-full border border-dashed border-dark-500 flex items-center justify-center">
                <Plus className="w-3.5 h-3.5" />
              </div>
              <span>Add Character</span>
            </button>
          </>
        )}
      </div>

      {/* Bottom nav */}
      <div className="border-t border-dark-600 p-2 flex gap-1">
        <button
          onClick={() => onNavigate('models')}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
        >
          <Cpu className="w-3.5 h-3.5" /> Models
        </button>
        <button
          onClick={() => onNavigate('characters')}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
        >
          <Users className="w-3.5 h-3.5" /> Characters
        </button>
        <button
          onClick={() => onNavigate('settings')}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
        >
          <Settings className="w-3.5 h-3.5" /> Settings
        </button>
      </div>
    </div>
  );
}
