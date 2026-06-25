import React, { useState, useRef } from 'react';
import {
  Plus, Trash2, Upload, User, Tag, FileJson, ImageIcon, ChevronDown, ChevronUp, Star
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { saveCharacter, deleteCharacter } from '../services/db';
import { parsePngCharacterCard, fileToDataUrl } from '../services/pngParser';
import type { Character } from '../types';
import { DEFAULT_ASSISTANT_CHARACTER } from '../services/defaultCharacter';

function generateId() {
  return crypto.randomUUID();
}

interface CharacterFormState {
  name: string;
  description: string;
  personality: string;
  scenario: string;
  firstMessage: string;
  systemPrompt: string;
  tags: string;
  avatarDataUrl: string;
}

const defaultForm: CharacterFormState = {
  name: '',
  description: '',
  personality: '',
  scenario: '',
  firstMessage: '',
  systemPrompt: '',
  tags: '',
  avatarDataUrl: '',
};

// ─── Avatar display ────────────────────────────────────────────────────────────
function Avatar({ character, size = 'md' }: { character: Character; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-sm' : size === 'lg' ? 'w-16 h-16 text-2xl' : 'w-10 h-10 text-base';
  const initials = character.name.charAt(0).toUpperCase();

  if (character.avatarDataUrl) {
    return (
      <img
        src={character.avatarDataUrl}
        alt={character.name}
        className={`${sizeClass} rounded-full object-cover flex-shrink-0`}
      />
    );
  }
  return (
    <div className={`${sizeClass} rounded-full bg-gradient-to-br from-brand-600 to-purple-600 flex items-center justify-center flex-shrink-0 font-semibold text-white`}>
      {initials}
    </div>
  );
}

export { Avatar };

// ─── Character form ────────────────────────────────────────────────────────────
interface CharacterFormProps {
  initial?: CharacterFormState;
  onSave: (form: CharacterFormState) => void;
  onCancel: () => void;
}

function CharacterForm({ initial = defaultForm, onSave, onCancel }: CharacterFormProps) {
  const [form, setForm] = useState<CharacterFormState>(initial);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const pngInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const update = (field: keyof CharacterFormState, value: string) =>
    setForm((f) => ({ ...f, [field]: value }));

  const toggle = (key: string) =>
    setExpanded((e) => ({ ...e, [key]: !e[key] }));

  const handlePngUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const card = await parsePngCharacterCard(file);
    if (card) {
      setForm({
        name: card.name,
        description: card.description,
        personality: card.personality,
        scenario: card.scenario,
        firstMessage: card.firstMessage,
        systemPrompt: card.systemPrompt,
        tags: card.tags.join(', '),
        avatarDataUrl: card.avatarDataUrl,
      });
    } else {
      // PNG didn't have embedded card — just use as avatar
      const dataUrl = await fileToDataUrl(file);
      update('avatarDataUrl', dataUrl);
      alert('No character card found in PNG. The image will be used as avatar only. Fill in the fields manually.');
    }
  };

  const handleJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      setForm((f) => ({
        ...f,
        name: data.name || f.name,
        description: data.description || f.description,
        personality: data.personality || f.personality,
        scenario: data.scenario || f.scenario,
        firstMessage: data.first_mes || data.firstMessage || f.firstMessage,
        systemPrompt: data.system_prompt || data.systemPrompt || f.systemPrompt,
        tags: (data.tags || []).join(', ') || f.tags,
      }));
    } catch {
      alert('Invalid JSON file');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    update('avatarDataUrl', dataUrl);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-5 bg-dark-700/60 rounded-xl border border-dark-500/60 animate-fade-in">
      {/* Quick import buttons */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => pngInputRef.current?.click()}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border border-dashed border-dark-400 text-dark-300 hover:border-brand-500 hover:text-brand-400 text-sm transition-all duration-200"
        >
          <ImageIcon className="w-4 h-4" /> Import PNG Card
        </button>
        <button
          type="button"
          onClick={() => jsonInputRef.current?.click()}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border border-dashed border-dark-400 text-dark-300 hover:border-brand-500 hover:text-brand-400 text-sm transition-all duration-200"
        >
          <FileJson className="w-4 h-4" /> Import JSON
        </button>
        <input ref={pngInputRef} type="file" accept=".png" className="hidden" onChange={handlePngUpload} />
        <input ref={jsonInputRef} type="file" accept=".json" className="hidden" onChange={handleJsonUpload} />
      </div>

      {/* Avatar + Name row */}
      <div className="flex gap-3 items-start">
        <div
          className="flex-shrink-0 cursor-pointer relative group"
          onClick={() => avatarInputRef.current?.click()}
        >
          {form.avatarDataUrl ? (
            <img src={form.avatarDataUrl} alt="avatar" className="w-16 h-16 rounded-xl object-cover" />
          ) : (
            <div className="w-16 h-16 rounded-xl bg-dark-600 border border-dark-500 flex items-center justify-center text-dark-400 group-hover:border-brand-500 group-hover:text-brand-400 transition-all">
              <User className="w-6 h-6" />
            </div>
          )}
          <div className="absolute inset-0 rounded-xl bg-dark-900/60 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
            <Upload className="w-4 h-4 text-white" />
          </div>
          <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
        </div>

        <div className="flex-1">
          <label className="block text-xs font-medium text-dark-200 mb-1.5">Name *</label>
          <input
            className="input-dark w-full"
            placeholder="Character name"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            required
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-medium text-dark-200 mb-1.5">Description</label>
        <textarea
          className="input-dark w-full h-20 resize-none"
          placeholder="Physical appearance, background, occupation..."
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
      </div>

      {/* Expandable sections */}
      {[
        { key: 'personality', label: 'Personality', placeholder: 'Traits, quirks, speech patterns...' },
        { key: 'scenario', label: 'Scenario', placeholder: 'Setting and context for the roleplay...' },
        { key: 'firstMessage', label: 'First Message', placeholder: 'What the character says first...' },
        { key: 'systemPrompt', label: 'System Prompt', placeholder: 'Additional instructions for the AI...' },
      ].map(({ key, label, placeholder }) => (
        <div key={key}>
          <button
            type="button"
            className="flex items-center justify-between w-full text-xs font-medium text-dark-200 mb-1.5 hover:text-dark-100 transition-colors"
            onClick={() => toggle(key)}
          >
            {label}
            {expanded[key] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {expanded[key] && (
            <textarea
              className="input-dark w-full h-20 resize-none animate-fade-in"
              placeholder={placeholder}
              value={form[key as keyof CharacterFormState]}
              onChange={(e) => update(key as keyof CharacterFormState, e.target.value)}
            />
          )}
        </div>
      ))}

      {/* Tags */}
      <div>
        <label className="block text-xs font-medium text-dark-200 mb-1.5 flex items-center gap-1.5">
          <Tag className="w-3 h-3" /> Tags <span className="text-dark-400 font-normal">(comma-separated)</span>
        </label>
        <input
          className="input-dark w-full"
          placeholder="anime, fantasy, tsundere..."
          value={form.tags}
          onChange={(e) => update('tags', e.target.value)}
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button type="submit" className="btn-primary flex-1">Save Character</button>
        <button type="button" className="btn-ghost px-4" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

// ─── Character Manager ─────────────────────────────────────────────────────────
export default function CharacterManager() {
  const { state, dispatch } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSave = async (form: CharacterFormState) => {
    const now = Date.now();
    const character: Character = {
      id: editingId || generateId(),
      name: form.name,
      description: form.description,
      personality: form.personality,
      scenario: form.scenario,
      firstMessage: form.firstMessage,
      systemPrompt: form.systemPrompt,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      avatarDataUrl: form.avatarDataUrl,
      createdAt: state.characters.find((c) => c.id === editingId)?.createdAt ?? now,
      updatedAt: now,
    };

    await saveCharacter(character);
    if (editingId) {
      dispatch({ type: 'UPDATE_CHARACTER', payload: character });
      setEditingId(null);
    } else {
      dispatch({ type: 'ADD_CHARACTER', payload: character });
    }
    setShowForm(false);
  };

  const handleDelete = async (id: string) => {
    await deleteCharacter(id);
    dispatch({ type: 'DELETE_CHARACTER', payload: id });
  };

  const editingCharacter = state.characters.find((c) => c.id === editingId);
  const editingFormData: CharacterFormState | undefined = editingCharacter
    ? {
        name: editingCharacter.name,
        description: editingCharacter.description,
        personality: editingCharacter.personality,
        scenario: editingCharacter.scenario,
        firstMessage: editingCharacter.firstMessage,
        systemPrompt: editingCharacter.systemPrompt,
        tags: editingCharacter.tags.join(', '),
        avatarDataUrl: editingCharacter.avatarDataUrl ?? '',
      }
    : undefined;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-dark-600">
        <div>
          <h1 className="text-lg font-semibold text-white">Characters</h1>
          <p className="text-xs text-dark-300 mt-0.5">Manage AI personas and character cards</p>
        </div>
        <button
          className="btn-primary flex items-center gap-2"
          onClick={() => { setShowForm(true); setEditingId(null); }}
        >
          <Plus className="w-4 h-4" /> Add Character
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-3">
        {/* New character form */}
        {showForm && !editingId && (
          <CharacterForm
            onSave={handleSave}
            onCancel={() => setShowForm(false)}
          />
        )}

        {/* Character cards */}
        {state.characters.map((character) => (
          <div key={character.id} className="animate-fade-in">
            {editingId === character.id ? (
              <CharacterForm
                initial={editingFormData}
                onSave={handleSave}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <div
                className={`glass-card p-4 flex items-center gap-4 transition-all duration-200 hover:border-dark-400 cursor-pointer ${
                  state.activeCharacterId === character.id
                    ? 'border-brand-500/60 glow-brand-sm'
                    : ''
                }`}
                onClick={() => dispatch({ type: 'SET_ACTIVE_CHARACTER', payload: character.id })}
              >
                <div className="relative">
                  <Avatar character={character} />
                  {character.id === DEFAULT_ASSISTANT_CHARACTER.id && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center">
                      <Star className="w-2.5 h-2.5 text-yellow-900" fill="currentColor" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-dark-100 truncate">{character.name}</span>
                    {state.activeCharacterId === character.id && (
                      <span className="text-xs bg-brand-600/20 text-brand-400 border border-brand-500/30 px-2 py-0.5 rounded-full">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-dark-400 mt-0.5 line-clamp-1">
                    {character.description || character.personality || 'No description'}
                  </p>
                  {character.tags.length > 0 && (
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {character.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="text-xs bg-dark-600 text-dark-300 px-1.5 py-0.5 rounded border border-dark-500">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {character.id !== DEFAULT_ASSISTANT_CHARACTER.id && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditingId(character.id); setShowForm(false); }}
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
                    >
                      <Upload className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(character.id); }}
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-dark-400 hover:text-red-400 hover:bg-red-600/10 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
