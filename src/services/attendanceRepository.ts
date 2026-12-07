import { createSeedData } from "../data";
import type { AppData, AttendanceRepository, StorageLike } from "../types";
import { clone } from "../utils/clone";
import { ATTENDANCE_STORAGE_KEY } from "../types";
import { LocalStorageService } from "./localStorageService";
function isAppData(value: unknown): value is AppData { if (!value || typeof value !== "object") return false; const data = value as Partial<AppData>; return data.version === 1 && Array.isArray(data.users) && Array.isArray(data.students) && Array.isArray(data.teachers) && Array.isArray(data.courses) && Array.isArray(data.sessions) && Array.isArray(data.attendance); }
export class LocalAttendanceRepository implements AttendanceRepository { private readonly storage: LocalStorageService<AppData>; constructor(storage?: StorageLike, private readonly now: () => string = () => new Date().toISOString()) { this.storage = new LocalStorageService(ATTENDANCE_STORAGE_KEY, storage); } getSnapshot(): AppData { const stored = this.storage.get(); if (isAppData(stored)) return clone(stored); const initial = createSeedData(); this.storage.set(initial); return clone(initial); } replace(data: AppData): AppData { const next = { ...clone(data), updatedAt: this.now() }; this.storage.set(next); return clone(next); } update(updater: (current: AppData) => AppData): AppData { return this.replace(updater(this.getSnapshot())); } reset(): AppData { return this.replace(createSeedData()); } }
export function createAttendanceRepository(storage?: StorageLike, now?: () => string): AttendanceRepository { return new LocalAttendanceRepository(storage, now); }

