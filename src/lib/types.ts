export interface TranscriptionWord {
	word: string;
	confidence: number; // 0–1
	start?: number; // seconds into audio
	end?: number; // seconds into audio
}

export interface Recording {
	id: string;
	name: string;
	audioUrl: string; // blob URL (valid for current browser session)
	words: TranscriptionWord[];
	createdAt: string;
}
