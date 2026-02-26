import { writable } from 'svelte/store';
import type { Recording } from '$lib/types';

export const recordings = writable<Recording[]>([]);
export const currentRecordingId = writable<string | null>(null);
