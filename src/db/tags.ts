import {getSetting, setSetting} from './index';
import {parseTags} from '../utils/tags';
import type {Tag} from '../utils/tags';

export async function loadTags(): Promise<Tag[]> {
  return parseTags(await getSetting('tags'));
}

export async function saveTags(tags: Tag[]): Promise<void> {
  await setSetting('tags', JSON.stringify(tags));
}