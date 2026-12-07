import type { StorageLike } from "../types";
const memory = new Map<string, string>();
const memoryStorage: StorageLike = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => { memory.set(key, value); }, removeItem: (key) => { memory.delete(key); } };
export function getBrowserStorage(): StorageLike { if (typeof window === "undefined") return memoryStorage; try { const key = "smart-attendance:storage-test"; window.localStorage.setItem(key, "ok"); window.localStorage.removeItem(key); return window.localStorage; } catch { return memoryStorage; } }
export class LocalStorageService<T> { constructor(private readonly key: string, private readonly storage: StorageLike = getBrowserStorage()) {} get(): T | null { const raw = this.storage.getItem(this.key); if (!raw) return null; try { return JSON.parse(raw) as T; } catch { return null; } } set(value: T): void { this.storage.setItem(this.key, JSON.stringify(value)); } remove(): void { this.storage.removeItem(this.key); } }
export function createMemoryStorage(): StorageLike { const values = new Map<string, string>(); return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: (key) => { values.delete(key); } }; }

