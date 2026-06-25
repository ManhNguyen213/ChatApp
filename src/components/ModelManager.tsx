import React, { useState } from 'react';
import {
  Plus, Trash2, Edit2, Check, X, ChevronDown, ChevronUp, Cpu, Key, Link, Server, Sliders, RotateCcw
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { saveModel, deleteModel } from '../services/db';
import type { Model, ModelProvider } from '../types';
import { DEFAULT_JAILBREAK } from '../services/llmService';

function generateId() {
  return crypto.randomUUID();
}

interface ModelFormState {
  name: string;
  provider: ModelProvider;
  apiKey: string;
  baseUrl: string;
  modelName: string;
  geminiModel: string;

  // Advanced model settings
  temperature: number;
  topP: number;
  topK: number;
  minP: number;
  repetitionPenalty: number;
  presencePenalty: number;
  frequencyPenalty: number;
  maxContext: number;
  maxTokens: number;
  jailbreakPrompt: string;
  mainPrompt: string;
}

const defaultForm: ModelFormState = {
  name: '',
  provider: 'openai',
  apiKey: '',
  baseUrl: '',
  modelName: 'gpt-4o',
  geminiModel: 'gemini-1.5-pro-latest',
  temperature: 0.85,
  topP: 1.0,
  topK: 0,
  minP: 0.0,
  repetitionPenalty: 1.0,
  presencePenalty: 0.0,
  frequencyPenalty: 0.0,
  maxContext: 4096,
  maxTokens: 2048,
  jailbreakPrompt: DEFAULT_JAILBREAK,
  mainPrompt: "Write {{char}}'s next reply in a fictional chat between {{char}} and {{user}}. Write character actions in *italics* and spoken dialogue in **bold**.",
};

const GEMINI_MODELS = [
  'gemini-3.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-pro-latest',
  'gemini-1.5-flash-latest',
  'gemini-1.0-pro',
];

const OPENAI_PRESETS = [
  { label: 'GPT-4o', value: 'gpt-4o' },
  { label: 'GPT-4o Mini', value: 'gpt-4o-mini' },
  { label: 'GPT-4 Turbo', value: 'gpt-4-turbo' },
  { label: 'Claude 3.5 Sonnet (OpenRouter)', value: 'anthropic/claude-3.5-sonnet' },
  { label: 'LLaMA 3 (OpenRouter)', value: 'meta-llama/llama-3-70b-instruct' },
];

interface ModelFormProps {
  initial?: ModelFormState;
  onSave: (form: ModelFormState) => void;
  onCancel: () => void;
}

function ModelForm({ initial = defaultForm, onSave, onCancel }: ModelFormProps) {
  const [form, setForm] = useState<ModelFormState>(initial);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const update = (field: keyof ModelFormState, value: string) =>
    setForm((f) => ({ ...f, [field]: value }));

  const updateNumber = (field: keyof ModelFormState, value: number) =>
    setForm((f) => ({ ...f, [field]: value }));

  const handleLoadSillyTavernDefaults = () => {
    setForm((f) => ({
      ...f,
      temperature: 1.0,
      topP: 1.0,
      topK: 0,
      minP: 0.0,
      repetitionPenalty: 1.0,
      presencePenalty: 0.0,
      frequencyPenalty: 0.0,
      maxContext: 4095,
      maxTokens: 300,
      mainPrompt: "Write {{char}}'s next reply in a fictional chat between {{char}} and {{user}}. Write character actions in *italics* and spoken dialogue in **bold**.",
      jailbreakPrompt: "", // SillyTavern default is empty in default.json
    }));
  };

  const handleResetToAppDefaults = () => {
    setForm((f) => ({
      ...f,
      temperature: defaultForm.temperature,
      topP: defaultForm.topP,
      topK: defaultForm.topK,
      minP: defaultForm.minP,
      repetitionPenalty: defaultForm.repetitionPenalty,
      presencePenalty: defaultForm.presencePenalty,
      frequencyPenalty: defaultForm.frequencyPenalty,
      maxContext: defaultForm.maxContext,
      maxTokens: defaultForm.maxTokens,
      mainPrompt: defaultForm.mainPrompt,
      jailbreakPrompt: defaultForm.jailbreakPrompt,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.apiKey.trim()) return;
    onSave(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-5 bg-dark-700/60 rounded-xl border border-dark-500/60 animate-fade-in">
      {/* Name */}
      <div>
        <label className="block text-xs font-medium text-dark-200 mb-1.5">Model Nickname *</label>
        <input
          className="input-dark w-full"
          placeholder="e.g. My GPT-4o"
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          required
        />
      </div>

      {/* Provider toggle */}
      <div>
        <label className="block text-xs font-medium text-dark-200 mb-1.5">Provider</label>
        <div className="flex gap-2">
          {(['openai', 'gemini'] as ModelProvider[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => update('provider', p)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all duration-200 ${
                form.provider === p
                  ? 'bg-brand-600/30 border-brand-500 text-brand-300'
                  : 'bg-dark-800 border-dark-500 text-dark-300 hover:border-dark-400'
              }`}
            >
              {p === 'openai' ? '⚡ OpenAI-Compatible' : '✦ Gemini'}
            </button>
          ))}
        </div>
      </div>

      {/* API Key */}
      <div>
        <label className="block text-xs font-medium text-dark-200 mb-1.5 flex items-center gap-1.5">
          <Key className="w-3 h-3" /> API Key *
        </label>
        <input
          className="input-dark w-full font-mono"
          type="password"
          placeholder={form.provider === 'gemini' ? 'AIza...' : 'sk-...'}
          value={form.apiKey}
          onChange={(e) => update('apiKey', e.target.value)}
          required
        />
      </div>

      {/* OpenAI-specific fields */}
      {form.provider === 'openai' && (
        <>
          <div>
            <label className="block text-xs font-medium text-dark-200 mb-1.5 flex items-center gap-1.5">
              <Cpu className="w-3 h-3" /> Model Name
            </label>
            <div className="relative">
              <input
                list="openai-presets"
                className="input-dark w-full"
                placeholder="gpt-4o"
                value={form.modelName}
                onChange={(e) => update('modelName', e.target.value)}
              />
              <datalist id="openai-presets">
                {OPENAI_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </datalist>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-300 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-dark-200 mb-1.5 flex items-center gap-1.5">
              <Link className="w-3 h-3" /> Base URL
              <span className="text-dark-400 font-normal">(optional — for local proxies / OpenRouter)</span>
            </label>
            <input
              className="input-dark w-full font-mono text-xs"
              placeholder="https://api.openai.com/v1"
              value={form.baseUrl}
              onChange={(e) => update('baseUrl', e.target.value)}
            />
            <p className="text-xs text-dark-400 mt-1">
              LM Studio: <code className="text-brand-400">http://localhost:1234/v1</code> &nbsp;·&nbsp;
              Ollama: <code className="text-brand-400">http://localhost:11434/v1</code> &nbsp;·&nbsp;
              OpenRouter: <code className="text-brand-400">https://openrouter.ai/api/v1</code>
            </p>
          </div>
        </>
      )}

      {/* Gemini-specific fields */}
      {form.provider === 'gemini' && (
        <div>
          <label className="block text-xs font-medium text-dark-200 mb-1.5 flex items-center gap-1.5">
            <Server className="w-3 h-3" /> Gemini Model
          </label>
          <select
            className="input-dark w-full"
            value={form.geminiModel}
            onChange={(e) => update('geminiModel', e.target.value)}
          >
            {GEMINI_MODELS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      )}

      {/* Advanced / Jailbreak Settings Collapsible */}
      <div className="border-t border-dark-600 pt-4">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center justify-between w-full text-xs font-semibold text-dark-300 hover:text-dark-100 transition-colors py-1 focus:outline-none"
        >
          <span className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5" /> Advanced Parameters & Jailbreaks
          </span>
          {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showAdvanced && (
          <div className="mt-4 space-y-4 animate-fade-in text-left">
            {/* Quick Actions */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleLoadSillyTavernDefaults}
                className="btn-ghost text-xs px-2.5 py-1.5 flex items-center gap-1 border border-dark-500 rounded-lg hover:bg-dark-600 transition-all text-dark-200"
              >
                <Sliders className="w-3 h-3 text-brand-400" /> SillyTavern Presets
              </button>
              <button
                type="button"
                onClick={handleResetToAppDefaults}
                className="btn-ghost text-xs px-2.5 py-1.5 flex items-center gap-1 border border-dark-500 rounded-lg hover:bg-dark-600 transition-all text-dark-200"
              >
                <RotateCcw className="w-3 h-3 text-red-400" /> App Defaults
              </button>
            </div>

            {/* Hyperparameters Grid */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {/* Temperature */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-medium text-dark-200">Temperature: {form.temperature}</label>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="2.0"
                  step="0.05"
                  value={form.temperature}
                  onChange={(e) => updateNumber('temperature', parseFloat(e.target.value))}
                  className="w-full h-1 bg-dark-600 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
              </div>

              {/* Top P */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-medium text-dark-200">Top P: {form.topP}</label>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={form.topP}
                  onChange={(e) => updateNumber('topP', parseFloat(e.target.value))}
                  className="w-full h-1 bg-dark-600 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
              </div>

              {/* Repetition Penalty */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-medium text-dark-200">Repetition Penalty: {form.repetitionPenalty}</label>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="2.0"
                  step="0.05"
                  value={form.repetitionPenalty}
                  onChange={(e) => updateNumber('repetitionPenalty', parseFloat(e.target.value))}
                  className="w-full h-1 bg-dark-600 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
              </div>

              {/* Min P */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-medium text-dark-200">Min P: {form.minP}</label>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={form.minP}
                  onChange={(e) => updateNumber('minP', parseFloat(e.target.value))}
                  className="w-full h-1 bg-dark-600 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
              </div>

              {/* Presence Penalty */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-medium text-dark-200">Presence Penalty: {form.presencePenalty}</label>
                </div>
                <input
                  type="range"
                  min="-2.0"
                  max="2.0"
                  step="0.1"
                  value={form.presencePenalty}
                  onChange={(e) => updateNumber('presencePenalty', parseFloat(e.target.value))}
                  className="w-full h-1 bg-dark-600 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
              </div>

              {/* Frequency Penalty */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-medium text-dark-200">Frequency Penalty: {form.frequencyPenalty}</label>
                </div>
                <input
                  type="range"
                  min="-2.0"
                  max="2.0"
                  step="0.1"
                  value={form.frequencyPenalty}
                  onChange={(e) => updateNumber('frequencyPenalty', parseFloat(e.target.value))}
                  className="w-full h-1 bg-dark-600 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
              </div>
            </div>

            {/* Numeric Fields */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-medium text-dark-200 mb-1">Top K</label>
                <input
                  type="number"
                  min="0"
                  value={form.topK}
                  onChange={(e) => updateNumber('topK', parseInt(e.target.value) || 0)}
                  className="input-dark w-full text-xs py-1.5"
                />
              </div>
              <div>
                <label className="block text-[10px] font-medium text-dark-200 mb-1">Max Context</label>
                <input
                  type="number"
                  min="1"
                  value={form.maxContext}
                  onChange={(e) => updateNumber('maxContext', parseInt(e.target.value) || 4096)}
                  className="input-dark w-full text-xs py-1.5"
                />
              </div>
            </div>

            {/* Max Response Tokens Slider */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-medium text-dark-200">Max Response Tokens: {form.maxTokens} tokens</label>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="16"
                  max="4096"
                  step="16"
                  value={form.maxTokens}
                  onChange={(e) => updateNumber('maxTokens', parseInt(e.target.value))}
                  className="flex-1 h-1.5 bg-dark-600 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
                <input
                  type="number"
                  min="16"
                  max="8192"
                  value={form.maxTokens}
                  onChange={(e) => updateNumber('maxTokens', parseInt(e.target.value) || 16)}
                  className="input-dark w-20 text-xs py-1.5 text-center font-mono"
                />
              </div>
            </div>

            {/* System Prompts */}
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-dark-200 mb-1">Main System Prompt</label>
                <textarea
                  className="input-dark w-full text-xs h-16 leading-relaxed resize-y"
                  placeholder="e.g. Write {{char}}'s next reply..."
                  value={form.mainPrompt}
                  onChange={(e) => update('mainPrompt', e.target.value)}
                />
                <p className="text-[10px] text-dark-400 mt-0.5">Supports {"{{char}}"} and {"{{user}}"}</p>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-dark-200 mb-1">Jailbreak / System Prompt</label>
                <textarea
                  className="input-dark w-full text-xs h-24 leading-relaxed resize-y font-mono"
                  placeholder="[SYSTEM: ...]"
                  value={form.jailbreakPrompt}
                  onChange={(e) => update('jailbreakPrompt', e.target.value)}
                />
                <p className="text-[10px] text-dark-400 mt-0.5">Appended to the beginning of the prompt context</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <button type="submit" className="btn-primary flex-1 flex items-center justify-center gap-2">
          <Check className="w-4 h-4" /> Save Model
        </button>
        <button type="button" className="btn-ghost px-4" onClick={onCancel}>
          <X className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
}

export default function ModelManager() {
  const { state, dispatch } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSave = async (form: ModelFormState) => {
    const now = Date.now();
    if (editingId) {
      const model: Model = {
        id: editingId,
        name: form.name,
        provider: form.provider,
        apiKey: form.apiKey,
        baseUrl: form.baseUrl || undefined,
        modelName: form.modelName || undefined,
        geminiModel: form.geminiModel || undefined,
        createdAt: state.models.find((m) => m.id === editingId)?.createdAt ?? now,
        temperature: form.temperature,
        topP: form.topP,
        topK: form.topK,
        minP: form.minP,
        repetitionPenalty: form.repetitionPenalty,
        presencePenalty: form.presencePenalty,
        frequencyPenalty: form.frequencyPenalty,
        maxContext: form.maxContext,
        maxTokens: form.maxTokens,
        jailbreakPrompt: form.jailbreakPrompt,
        mainPrompt: form.mainPrompt,
      };
      await saveModel(model);
      dispatch({ type: 'UPDATE_MODEL', payload: model });
      setEditingId(null);
    } else {
      const model: Model = {
        id: generateId(),
        name: form.name,
        provider: form.provider,
        apiKey: form.apiKey,
        baseUrl: form.baseUrl || undefined,
        modelName: form.modelName || undefined,
        geminiModel: form.geminiModel || undefined,
        createdAt: now,
        temperature: form.temperature,
        topP: form.topP,
        topK: form.topK,
        minP: form.minP,
        repetitionPenalty: form.repetitionPenalty,
        presencePenalty: form.presencePenalty,
        frequencyPenalty: form.frequencyPenalty,
        maxContext: form.maxContext,
        maxTokens: form.maxTokens,
        jailbreakPrompt: form.jailbreakPrompt,
        mainPrompt: form.mainPrompt,
      };
      await saveModel(model);
      dispatch({ type: 'ADD_MODEL', payload: model });
      if (!state.activeModelId) {
        dispatch({ type: 'SET_ACTIVE_MODEL', payload: model.id });
      }
    }
    setShowForm(false);
  };

  const handleDelete = async (id: string) => {
    await deleteModel(id);
    dispatch({ type: 'DELETE_MODEL', payload: id });
  };

  const handleEdit = (model: Model) => {
    setEditingId(model.id);
    setShowForm(false);
  };

  const editingModel = state.models.find((m) => m.id === editingId);
  const editingFormData: ModelFormState | undefined = editingModel
    ? {
        name: editingModel.name,
        provider: editingModel.provider,
        apiKey: editingModel.apiKey,
        baseUrl: editingModel.baseUrl ?? '',
        modelName: editingModel.modelName ?? '',
        geminiModel: editingModel.geminiModel ?? 'gemini-1.5-pro-latest',
        temperature: editingModel.temperature ?? defaultForm.temperature,
        topP: editingModel.topP ?? defaultForm.topP,
        topK: editingModel.topK ?? defaultForm.topK,
        minP: editingModel.minP ?? defaultForm.minP,
        repetitionPenalty: editingModel.repetitionPenalty ?? defaultForm.repetitionPenalty,
        presencePenalty: editingModel.presencePenalty ?? defaultForm.presencePenalty,
        frequencyPenalty: editingModel.frequencyPenalty ?? defaultForm.frequencyPenalty,
        maxContext: editingModel.maxContext ?? defaultForm.maxContext,
        maxTokens: editingModel.maxTokens ?? defaultForm.maxTokens,
        jailbreakPrompt: editingModel.jailbreakPrompt ?? defaultForm.jailbreakPrompt,
        mainPrompt: editingModel.mainPrompt ?? defaultForm.mainPrompt,
      }
    : undefined;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-dark-600">
        <div>
          <h1 className="text-lg font-semibold text-white">AI Models</h1>
          <p className="text-xs text-dark-300 mt-0.5">Configure LLM backends for your chats</p>
        </div>
        <button
          className="btn-primary flex items-center gap-2"
          onClick={() => { setShowForm(true); setEditingId(null); }}
        >
          <Plus className="w-4 h-4" /> Add Model
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Add form */}
        {showForm && !editingId && (
          <ModelForm
            onSave={handleSave}
            onCancel={() => setShowForm(false)}
          />
        )}

        {/* Model list */}
        {state.models.length === 0 && !showForm && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-dark-700 border border-dark-500 flex items-center justify-center mb-4">
              <Cpu className="w-8 h-8 text-dark-300" />
            </div>
            <p className="text-dark-200 font-medium">No models configured yet</p>
            <p className="text-dark-400 text-sm mt-1">Add an OpenAI-compatible or Gemini model to start chatting</p>
          </div>
        )}

        {state.models.map((model) => (
          <div key={model.id} className="animate-fade-in">
            {editingId === model.id ? (
              <ModelForm
                initial={editingFormData}
                onSave={handleSave}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <div
                className={`glass-card p-4 flex items-center gap-4 transition-all duration-200 hover:border-dark-400 ${
                  state.activeModelId === model.id ? 'border-brand-500/60 glow-brand-sm' : ''
                }`}
              >
                <button
                  onClick={() => dispatch({ type: 'SET_ACTIVE_MODEL', payload: model.id })}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                    state.activeModelId === model.id
                      ? 'bg-brand-600 text-white'
                      : 'bg-dark-600 text-dark-300 hover:bg-dark-500'
                  }`}
                >
                  {model.provider === 'gemini' ? '✦' : '⚡'}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-dark-100 truncate">{model.name}</span>
                    {state.activeModelId === model.id && (
                      <span className="text-xs bg-brand-600/20 text-brand-400 border border-brand-500/30 px-2 py-0.5 rounded-full">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-dark-400 mt-0.5 truncate">
                    {model.provider === 'gemini'
                      ? `Gemini · ${model.geminiModel}`
                      : `${model.modelName || 'OpenAI'} · ${model.baseUrl || 'api.openai.com'}`}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleEdit(model)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-600 transition-all"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(model.id)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-dark-400 hover:text-red-400 hover:bg-red-600/10 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
