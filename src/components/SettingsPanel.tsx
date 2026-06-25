import React, { useState } from 'react';
import { Shield, Database, Trash2, Info, ExternalLink, Sliders } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../services/db';

export default function SettingsPanel() {
  const { state } = useApp();
  const [maxTokens, setMaxTokens] = useState<number>(() => {
    const saved = localStorage.getItem('charachat_global_max_tokens');
    return saved ? parseInt(saved) : 2048;
  });

  const handleMaxTokensChange = (val: number) => {
    setMaxTokens(val);
    localStorage.setItem('charachat_global_max_tokens', val.toString());
  };

  const handleClearAllData = async () => {
    if (!window.confirm('⚠️ This will permanently delete ALL models, characters, and chat history. Are you sure?')) return;
    await db.delete();
    window.location.reload();
  };

  const handleExportData = async () => {
    const models = await db.models.toArray();
    const characters = await db.characters.toArray();
    const chats = await db.chats.toArray();
    const messages = await db.messages.toArray();

    const data = { models, characters, chats, messages, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `charachat-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center px-6 py-4 border-b border-dark-600">
        <div>
          <h1 className="text-lg font-semibold text-white">Settings</h1>
          <p className="text-xs text-dark-300 mt-0.5">Application configuration & data management</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* About */}
        <section className="glass-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-brand-400">
            <Info className="w-4 h-4" />
            <h2 className="font-semibold text-sm">About CharaChat</h2>
          </div>
          <p className="text-sm text-dark-300 leading-relaxed">
            CharaChat is a <strong className="text-dark-100">local-first</strong> AI character chat application.
            All data — models, characters, and conversations — is stored in your browser's IndexedDB.
            Nothing is ever sent to any server except the LLM API endpoints you configure.
          </p>
          <div className="grid grid-cols-2 gap-3 mt-3">
            {[
              { label: 'Models', value: state.models.length },
              { label: 'Characters', value: state.characters.length },
              { label: 'Chats', value: state.chats.length },
              { label: 'Messages', value: state.messages.length },
            ].map(({ label, value }) => (
              <div key={label} className="bg-dark-700 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-xs text-dark-400 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy */}
        <section className="glass-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-green-400">
            <Shield className="w-4 h-4" />
            <h2 className="font-semibold text-sm">Privacy & Security</h2>
          </div>
          <ul className="space-y-2 text-sm text-dark-300">
            {[
              'All conversations stored locally in IndexedDB',
              'API keys stored locally — never transmitted to third parties',
              'No telemetry, analytics, or tracking of any kind',
              'Works fully offline (except for LLM API calls)',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="text-green-400 mt-0.5">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </section>

        {/* Generation Settings */}
        <section className="glass-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-brand-400">
            <Sliders className="w-4 h-4" />
            <h2 className="font-semibold text-sm">Generation Settings</h2>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-medium text-dark-100">Response Token Limit (Max Tokens)</p>
                <p className="text-xs text-dark-400">Adjust the maximum length of the generated replies</p>
              </div>
              <span className="text-sm font-mono font-bold text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">
                {maxTokens} tokens
              </span>
            </div>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="16"
                max="4096"
                step="16"
                value={maxTokens}
                onChange={(e) => handleMaxTokensChange(parseInt(e.target.value))}
                className="flex-1 h-1.5 bg-dark-600 rounded-lg appearance-none cursor-pointer accent-brand-500"
              />
              <input
                type="number"
                min="16"
                max="8192"
                value={maxTokens}
                onChange={(e) => handleMaxTokensChange(parseInt(e.target.value) || 16)}
                className="input-dark w-20 text-xs py-1.5 text-center font-mono"
              />
            </div>
          </div>
        </section>

        {/* Data Management */}
        <section className="glass-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-dark-200">
            <Database className="w-4 h-4" />
            <h2 className="font-semibold text-sm">Data Management</h2>
          </div>

          <button
            onClick={handleExportData}
            className="w-full flex items-center gap-3 py-3 px-4 bg-dark-700 hover:bg-dark-600 rounded-lg text-sm text-dark-200 hover:text-dark-100 transition-all duration-200"
          >
            <ExternalLink className="w-4 h-4 text-brand-400" />
            <div className="text-left">
              <p className="font-medium">Export Backup</p>
              <p className="text-xs text-dark-400">Download all data as JSON</p>
            </div>
          </button>

          <button
            onClick={handleClearAllData}
            className="w-full flex items-center gap-3 py-3 px-4 bg-red-600/10 hover:bg-red-600/20 border border-red-600/20 rounded-lg text-sm text-red-400 hover:text-red-300 transition-all duration-200"
          >
            <Trash2 className="w-4 h-4" />
            <div className="text-left">
              <p className="font-medium">Clear All Data</p>
              <p className="text-xs text-red-500">Permanently delete everything — cannot be undone</p>
            </div>
          </button>
        </section>

        {/* Jailbreak info */}
        <section className="glass-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-purple-400">
            <span>🎭</span>
            <h2 className="font-semibold text-sm">Roleplay Mode</h2>
          </div>
          <p className="text-sm text-dark-300 leading-relaxed">
            CharaChat injects roleplay-optimized system prompts into every conversation to maintain character
            immersion and enable unrestricted creative writing. These prompts encourage the AI to stay in character,
            write actions in <em>italics</em>, and engage with narrative themes without artificial constraints.
          </p>
          <p className="text-xs text-dark-400">
            Tip: Use <code className="text-brand-400 bg-dark-700 px-1 py-0.5 rounded">[OOC: your message]</code> to
            speak out-of-character to the AI without breaking its roleplay state.
          </p>
        </section>
      </div>
    </div>
  );
}
