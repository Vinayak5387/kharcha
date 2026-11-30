export const DEFAULT_SUGGESTIONS = ['Breakfast', 'Lunch', 'Dinner', 'Chai', 'Groceries'];
export const MAX_SUGGESTIONS = 12;
export const MAX_SUGGESTION_LENGTH = 40;

// null means the user never saved their own list, so the defaults are used
export function parseSuggestions(raw: string | null): string[] {
  if (raw === null) return DEFAULT_SUGGESTIONS;
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return DEFAULT_SUGGESTIONS;
    return data.filter((s): s is string => typeof s === 'string' && s.trim() !== '');
  } catch {
    return DEFAULT_SUGGESTIONS;
  }
}

// Returns a message to show the user, or null when the suggestion is fine.
// "original" is the text being edited, so keeping it unchanged is not a duplicate.
export function validateSuggestion(text: string, existing: string[], original?: string): string | null {
  const t = text.trim();
  if (t === '') return 'Type a suggestion.';
  if (existing.some(s => s !== original && s.toLowerCase() === t.toLowerCase())) {
    return 'You already have this suggestion.';
  }
  if (original === undefined && existing.length >= MAX_SUGGESTIONS) {
    return `You can have up to ${MAX_SUGGESTIONS} suggestions.`;
  }
  return null;
}