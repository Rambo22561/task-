import { ChatMessage, IChatRepository } from '../types';
import { STORAGE_KEYS } from '../config/constants';
import { readStorage, writeStorage } from './localStorageClient';

export const localChatRepository: IChatRepository = {
  async listByUser(userId: string): Promise<ChatMessage[]> {
    const all = readStorage<ChatMessage[]>(STORAGE_KEYS.chatMessages, []);
    return all
      .filter((msg) => msg.userId === userId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async append(message: ChatMessage): Promise<ChatMessage> {
    const all = readStorage<ChatMessage[]>(STORAGE_KEYS.chatMessages, []);
    all.push(message);
    writeStorage(STORAGE_KEYS.chatMessages, all.slice(-300));
    return message;
  },

  async updateMessage(message: ChatMessage): Promise<ChatMessage> {
    const all = readStorage<ChatMessage[]>(STORAGE_KEYS.chatMessages, []);
    const idx = all.findIndex((item) => item.id === message.id && item.userId === message.userId);
    if (idx >= 0) {
      all[idx] = message;
    } else {
      all.push(message);
    }
    writeStorage(STORAGE_KEYS.chatMessages, all);
    return message;
  },

  async clear(userId: string): Promise<void> {
    const all = readStorage<ChatMessage[]>(STORAGE_KEYS.chatMessages, []);
    const next = all.filter((item) => item.userId !== userId);
    writeStorage(STORAGE_KEYS.chatMessages, next);
  },
};
