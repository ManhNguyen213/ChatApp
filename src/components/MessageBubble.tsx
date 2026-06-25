import { useEffect, useRef } from 'react';
import { Marked } from 'marked';
import type { Message } from '../types';

// Create a synchronous Marked instance (no async extensions → always returns string)
const md = new Marked({ breaks: true, gfm: true });

function renderMarkdown(content: string): string {
  const result = md.parse(content);
  // Without async:true, parse() is always synchronous
  if (typeof result === 'string') return result;
  return content; // fallback for type safety
}

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  characterName?: string;
  characterAvatar?: string;
}

function UserAvatar() {
  return (
    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center flex-shrink-0 text-xs font-bold text-white shadow-lg">
      You
    </div>
  );
}

function CharacterAvatarDisplay({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="w-8 h-8 rounded-full object-cover flex-shrink-0 shadow-lg ring-1 ring-brand-500/30"
      />
    );
  }
  return (
    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center flex-shrink-0 text-xs font-bold text-white shadow-lg">
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

export default function MessageBubble({
  message,
  isStreaming,
  characterName = 'AI',
  characterAvatar,
}: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.innerHTML = renderMarkdown(message.content);
    }
  }, [message.content]);

  if (message.role === 'system') return null;

  return (
    <div
      className={`flex gap-3 animate-fade-in ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start group`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0 mt-0.5">
        {isUser ? (
          <UserAvatar />
        ) : (
          <CharacterAvatarDisplay name={characterName} avatarUrl={characterAvatar} />
        )}
      </div>

      {/* Bubble */}
      <div className={`max-w-[75%] flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Name label */}
        <span className="text-xs text-dark-400 px-1 group-hover:text-dark-300 transition-colors">
          {isUser ? 'You' : characterName}
        </span>

        <div
          className={`relative rounded-2xl px-4 py-3 shadow-md transition-all duration-200 ${
            isUser
              ? 'bubble-user rounded-tr-sm'
              : 'bubble-assistant rounded-tl-sm'
          }`}
        >
          {/* Streaming shimmer overlay */}
          {isStreaming && !isUser && (
            <div className="absolute inset-0 rounded-2xl rounded-tl-sm overflow-hidden pointer-events-none">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer" />
            </div>
          )}

          {/* Message content */}
          <div
            ref={contentRef}
            className={`prose-chat ${isStreaming && !isUser ? 'typing-cursor' : ''}`}
          />

          {/* Empty state during streaming */}
          {isStreaming && !message.content && (
            <div className="flex gap-1.5 items-center h-5">
              <span className="w-2 h-2 bg-dark-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-dark-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-dark-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          )}
        </div>

        {/* Timestamp */}
        <span className="text-xs text-dark-500 px-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}
