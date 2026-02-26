// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}

	// Web Speech API types not yet fully covered by TypeScript's lib.dom.d.ts
	interface SpeechRecognitionEvent extends Event {
		readonly resultIndex: number;
		readonly results: SpeechRecognitionResultList;
	}

	interface SpeechRecognition extends EventTarget {
		continuous: boolean;
		interimResults: boolean;
		lang: string;
		maxAlternatives: number;
		onresult: ((event: SpeechRecognitionEvent) => void) | null;
		onerror: ((event: Event) => void) | null;
		onend: ((event: Event) => void) | null;
		start(): void;
		stop(): void;
		abort(): void;
	}

	declare var SpeechRecognition: {
		prototype: SpeechRecognition;
		new (): SpeechRecognition;
	};
}

export {};
