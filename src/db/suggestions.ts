import {getSetting, setSetting} from './index';
import {parseSuggestions} from '../utils/suggestions';

export async function loadSuggestions(): Promise<string[]> {
  return parseSuggestions(await getSetting('suggestions'));
}

export async function saveSuggestions(list: string[]): Promise<void> {
  await setSetting('suggestions', JSON.stringify(list));
}