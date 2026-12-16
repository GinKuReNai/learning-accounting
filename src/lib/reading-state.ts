export interface ReadingRecord {
  anchor: string;
  heading: string;
  visitedAt: number;
  completed: boolean;
  notes: Record<string, string>;
}

const key = (id: string) => `accounting:reading:v1:${id}`;

export function readLesson(id: string): ReadingRecord | undefined {
  try {
    const raw = localStorage.getItem(key(id));
    if (!raw) return;
    const value = JSON.parse(raw) as ReadingRecord | null;
    if (!value || typeof value.anchor !== 'string' || typeof value.heading !== 'string' ||
      !Number.isFinite(value.visitedAt) || typeof value.completed !== 'boolean' ||
      !value.notes || typeof value.notes !== 'object' || Array.isArray(value.notes) ||
      Object.values(value.notes).some((note) => typeof note !== 'string')) return;
    return value;
  } catch {
    return;
  }
}

export function saveLesson(id: string, record: ReadingRecord): boolean {
  try {
    localStorage.setItem(key(id), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
