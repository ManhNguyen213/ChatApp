import Dexie, { type Table } from 'dexie';
import type { Model, Character, Chat, Message } from '../types';

class CharaChatDatabase extends Dexie {
  models!: Table<Model>;
  characters!: Table<Character>;
  chats!: Table<Chat>;
  messages!: Table<Message>;

  constructor() {
    super('CharaChatDB');

    this.version(1).stores({
      models: 'id, provider, name, createdAt',
      characters: 'id, name, createdAt, updatedAt',
      chats: 'id, characterId, modelId, createdAt, updatedAt',
      messages: 'id, chatId, role, createdAt',
    });
  }
}

export const db = new CharaChatDatabase();

// ─── Model CRUD ────────────────────────────────────────────────────────────────
export async function getAllModels(): Promise<Model[]> {
  return db.models.orderBy('createdAt').toArray();
}

export async function saveModel(model: Model): Promise<void> {
  await db.models.put(model);
}

export async function deleteModel(id: string): Promise<void> {
  await db.models.delete(id);
}

// ─── Character CRUD ────────────────────────────────────────────────────────────
export async function getAllCharacters(): Promise<Character[]> {
  return db.characters.orderBy('createdAt').toArray();
}

export async function saveCharacter(character: Character): Promise<void> {
  await db.characters.put(character);
}

export async function deleteCharacter(id: string): Promise<void> {
  await db.characters.delete(id);
}

// ─── Chat CRUD ─────────────────────────────────────────────────────────────────
export async function getAllChats(): Promise<Chat[]> {
  return db.chats.orderBy('updatedAt').reverse().toArray();
}

export async function saveChat(chat: Chat): Promise<void> {
  await db.chats.put(chat);
}

export async function deleteChat(id: string): Promise<void> {
  await db.chats.delete(id);
  // Cascade delete messages
  await db.messages.where('chatId').equals(id).delete();
}

// ─── Message CRUD ──────────────────────────────────────────────────────────────
export async function getMessagesForChat(chatId: string): Promise<Message[]> {
  return db.messages.where('chatId').equals(chatId).sortBy('createdAt');
}

export async function saveMessage(message: Message): Promise<void> {
  await db.messages.put(message);
}

export async function updateMessageContent(id: string, content: string, streaming = false): Promise<void> {
  await db.messages.update(id, { content, streaming });
}

export async function deleteMessage(id: string): Promise<void> {
  await db.messages.delete(id);
}
