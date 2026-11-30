export type Tag = {id: string; marker: string; label: string};

// Shown until the user changes their tags. It is also a ready example of how tags work.
export const DEFAULT_TAGS: Tag[] = [{id: 'cook', marker: '(M)', label: 'Cook'}];

export const MAX_TAGS = 8;

function isTag(value: unknown): value is Tag {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.marker === 'string' && v.marker.length > 0 && typeof v.label === 'string';
}

// null means the user never saved tags, so the defaults are used
export function parseTags(raw: string | null): Tag[] {
  if (raw === null) return DEFAULT_TAGS;
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isTag) : DEFAULT_TAGS;
  } catch {
    return DEFAULT_TAGS;
  }
}

export function newTagId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// The first tag whose marker appears in the note (not case-sensitive)
export function findTag(title: string, tags: Tag[]): Tag | null {
  const lower = title.toLowerCase();
  return tags.find(t => lower.includes(t.marker.toLowerCase())) ?? null;
}

// "Dinner (M)" -> "Dinner"
export function stripMarker(title: string, marker: string): string {
  const at = title.toLowerCase().indexOf(marker.toLowerCase());
  if (at === -1) return title.trim();
  return (title.slice(0, at) + ' ' + title.slice(at + marker.length)).replace(/\s+/g, ' ').trim();
}

// Adds the marker to a note, or removes it if it is already there
export function toggleMarker(note: string, marker: string, maxLength: number): string {
  if (note.toLowerCase().includes(marker.toLowerCase())) return stripMarker(note, marker);
  const next = `${note.trim()} ${marker}`.trim();
  return next.length <= maxLength ? next : note;
}

// Returns a message to show the user, or null when the tag is fine
export function validateTag(marker: string, label: string, tags: Tag[], editingId?: string): string | null {
  const m = marker.trim();
  const l = label.trim();
  const others = tags.filter(t => t.id !== editingId);
  if (l === '') return 'Give the tag a name.';
  if (m.length < 2) return 'The marker needs at least 2 characters, like (M).';
  if (others.some(t => t.marker.toLowerCase() === m.toLowerCase())) return 'Another tag already uses this marker.';
  if (others.some(t => t.label.toLowerCase() === l.toLowerCase())) return 'Another tag already has this name.';
  if (!editingId && tags.length >= MAX_TAGS) return `You can have up to ${MAX_TAGS} tags.`;
  return null;
}