import type { AppData } from "./attendance";
export const ATTENDANCE_STORAGE_KEY = "smart-attendance:data:v1";
export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void; }
export interface AttendanceRepository { getSnapshot(): AppData; replace(data: AppData): AppData; update(updater: (current: AppData) => AppData): AppData; reset(): AppData; }

