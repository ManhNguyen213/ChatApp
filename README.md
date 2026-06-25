# CharaChat — Local-First AI Character Chat

A fully **local-first** AI character chat application with no backend required. All data is stored in your browser's IndexedDB.

## 🚀 Quick Start

**1. Build & verify (one-time)**
```
npm run build
```
Or double-click `build.bat`

**2. Start the dev server**
```
npm run dev
```
Or double-click `start-dev.bat` → opens at **http://localhost:5173**

---

## 📁 Project Structure

```
src/
├── types/index.ts              # All TypeScript types
├── services/
│   ├── db.ts                   # IndexedDB via Dexie.js
│   ├── llmService.ts           # Streaming LLM (OpenAI + Gemini)
│   ├── pngParser.ts            # PNG character card reader
│   └── defaultCharacter.ts     # Built-in Assistant character
├── context/AppContext.tsx       # Global state (useReducer)
└── components/
    ├── Sidebar.tsx             # Collapsible sidebar
    ├── ChatCanvas.tsx          # Main chat view (streaming)
    ├── MessageBubble.tsx       # Markdown message renderer
    ├── ModelManager.tsx        # LLM model configuration
    ├── CharacterManager.tsx    # Character card management
    └── SettingsPanel.tsx       # Settings & data management
```

---

## ⚙️ Supported Models

### OpenAI-Compatible
Works with any OpenAI-compatible endpoint:
| Provider | Base URL |
|---|---|
| OpenAI | `https://api.openai.com/v1` (default) |
| OpenRouter | `https://openrouter.ai/api/v1` |
| LM Studio | `http://localhost:1234/v1` |
| Ollama | `http://localhost:11434/v1` |

### Gemini
Use your [Google AI Studio](https://aistudio.google.com) API key with models like `gemini-2.0-flash` or `gemini-1.5-pro-latest`.

---

## 🎭 Character Cards

- **PNG cards**: Upload any SillyTavern-format PNG — metadata is extracted from `tEXt` chunks (V1 & V2 spec)
- **JSON + avatar**: Manually fill fields or upload a JSON descriptor alongside an avatar image
- **Default character**: A built-in "Assistant" guides you through setup on first launch

---

## 🔐 Privacy

- All data (models, characters, chats) lives in **browser IndexedDB**
- API keys are stored locally and never transmitted to third parties
- Zero telemetry or analytics

---

## 💬 Chat Features

- **Real-time streaming** — token-by-token display via Fetch ReadableStream
- **Markdown rendering** — bold, italics, code blocks, tables
- **Per-session memory** — message history is isolated per chat
- **Roleplay mode** — jailbreak system prompt prepended for uninhibited creative writing
- **OOC mode** — use `[OOC: message]` to speak out-of-character
- **Export backup** — download all data as JSON from Settings
