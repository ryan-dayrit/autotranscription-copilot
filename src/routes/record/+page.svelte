<script lang="ts">
	import { goto } from '$app/navigation';
	import { onDestroy } from 'svelte';
	import { recordings, currentRecordingId } from '$lib/stores/recordings';
	import type { TranscriptionWord } from '$lib/types';

	// ── Shared state ──────────────────────────────────────────────────────────
	let activeTab = $state<'record' | 'upload'>('record');
	let recordingName = $state('');
	let errorMessage = $state('');

	// ── Record tab state ──────────────────────────────────────────────────────
	let isRecording = $state(false);
	let finalWords = $state<TranscriptionWord[]>([]);
	let interimText = $state('');
	let hasSpeechSupport = $state(false);
	let recordingDuration = $state(0);

	let mediaRecorder: MediaRecorder | null = null;
	let audioChunks: Blob[] = [];
	let recognition: SpeechRecognition | null = null;
	let durationTimer: ReturnType<typeof setInterval> | null = null;

	// canvas waveform
	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let animFrameId = 0;
	let analyser: AnalyserNode | null = null;

	// ── Upload tab state ──────────────────────────────────────────────────────
	let uploadedFile = $state<File | null>(null);

	// Default confidence when the Web Speech API returns 0 (common for some browsers/accents)
	const DEFAULT_SPEECH_CONFIDENCE = 0.5;
	// Default word probability when Whisper omits it (mid-range, non-committal)
	const DEFAULT_WHISPER_WORD_PROBABILITY = 0.75;
	// Default log-probability for a Whisper segment with no avg_logprob (~60% confidence after exp())
	const DEFAULT_WHISPER_AVG_LOGPROB = -0.5;
	let uploadedWords = $state<TranscriptionWord[]>([]);
	let apiKey = $state('');
	let isTranscribing = $state(false);

	// ── Confidence helpers ────────────────────────────────────────────────────
	function confidenceStyle(conf: number): string {
		if (conf >= 0.85) return 'background:#dcfce7;color:#15803d';
		if (conf >= 0.65) return 'background:#fef9c3;color:#854d0e';
		if (conf >= 0.45) return 'background:#ffedd5;color:#c2410c';
		return 'background:#fee2e2;color:#b91c1c';
	}

	// ── Check for Speech Recognition API on mount ─────────────────────────────
	$effect(() => {
		if (typeof window !== 'undefined') {
			hasSpeechSupport = !!(
				(window as Window & { SpeechRecognition?: unknown }).SpeechRecognition ||
				(window as Window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
			);
			// Restore saved API key
			apiKey = localStorage.getItem('openai_api_key') ?? '';
		}
	});

	// ── Recording ─────────────────────────────────────────────────────────────
	async function startRecording() {
		errorMessage = '';
		finalWords = [];
		interimText = '';
		recordingDuration = 0;
		audioChunks = [];

		let stream: MediaStream;
		try {
			stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		} catch {
			errorMessage = 'Cannot access microphone. Please allow microphone permission and try again.';
			return;
		}

		// ── Waveform visualiser ──
		try {
			const ctx = new AudioContext();
			analyser = ctx.createAnalyser();
			analyser.fftSize = 2048;
			ctx.createMediaStreamSource(stream).connect(analyser);
			drawWaveform();
		} catch {
			/* visualiser is optional */
		}

		// ── MediaRecorder ──
		mediaRecorder = new MediaRecorder(stream);
		mediaRecorder.ondataavailable = (e) => {
			if (e.data.size > 0) audioChunks.push(e.data);
		};
		mediaRecorder.start(100);

		// ── Duration timer ──
		durationTimer = setInterval(() => recordingDuration++, 1000);

		// ── Speech Recognition ──
		if (hasSpeechSupport) {
			const SR =
				(window as Window & { SpeechRecognition?: new () => SpeechRecognition }).SpeechRecognition ||
				(window as Window & { webkitSpeechRecognition?: new () => SpeechRecognition })
					.webkitSpeechRecognition!;
			recognition = new SR();
			recognition.continuous = true;
			recognition.interimResults = true;
			recognition.lang = 'en-US';

			recognition.onresult = (event: SpeechRecognitionEvent) => {
				let interim = '';
				for (let i = event.resultIndex; i < event.results.length; i++) {
					const result = event.results[i];
					if (result.isFinal) {
						const conf = result[0].confidence > 0 ? result[0].confidence : DEFAULT_SPEECH_CONFIDENCE;
						result[0].transcript
							.trim()
							.split(/\s+/)
							.filter(Boolean)
							.forEach((w: string) => finalWords.push({ word: w, confidence: conf }));
						finalWords = [...finalWords]; // trigger reactivity
					} else {
						interim += result[0].transcript;
					}
				}
				interimText = interim;
			};
			recognition.onerror = () => {
				/* ignore non-fatal SR errors */
			};
			recognition.start();
		}

		isRecording = true;
	}

	function stopRecording(): Promise<string> {
		return new Promise((resolve) => {
			cancelAnimationFrame(animFrameId);
			if (durationTimer) clearInterval(durationTimer);

			if (recognition) {
				recognition.stop();
				recognition = null;
			}
			interimText = '';

			if (mediaRecorder) {
				mediaRecorder.onstop = () => {
					const blob = new Blob(audioChunks, { type: 'audio/webm' });
					resolve(URL.createObjectURL(blob));
					mediaRecorder?.stream.getTracks().forEach((t) => t.stop());
				};
				mediaRecorder.stop();
			} else {
				resolve('');
			}
			isRecording = false;
		});
	}

	async function saveRecording() {
		const audioUrl = await stopRecording();
		const id = crypto.randomUUID();
		recordings.update((recs) => [
			...recs,
			{
				id,
				name: recordingName.trim() || `Recording ${new Date().toLocaleTimeString()}`,
				audioUrl,
				words: finalWords,
				createdAt: new Date().toISOString()
			}
		]);
		currentRecordingId.set(id);
		goto('/playback');
	}

	// ── Waveform canvas ───────────────────────────────────────────────────────
	function drawWaveform() {
		if (!analyser || !canvasEl) {
			animFrameId = requestAnimationFrame(drawWaveform);
			return;
		}
		const canvas = canvasEl;
		const ctx = canvas.getContext('2d')!;
		const data = new Uint8Array(analyser.fftSize);
		analyser.getByteTimeDomainData(data);

		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.beginPath();
		ctx.strokeStyle = '#3b82f6';
		ctx.lineWidth = 2;

		const sliceWidth = canvas.width / data.length;
		let x = 0;
		for (let i = 0; i < data.length; i++) {
			const v = data[i] / 128.0;
			const y = (v * canvas.height) / 2;
			if (i === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
			x += sliceWidth;
		}
		ctx.stroke();
		animFrameId = requestAnimationFrame(drawWaveform);
	}

	// ── Upload ────────────────────────────────────────────────────────────────
	function handleFileSelect(event: Event) {
		const input = event.target as HTMLInputElement;
		uploadedFile = input.files?.[0] ?? null;
		uploadedWords = [];
		errorMessage = '';
	}

	async function transcribeUpload() {
		if (!uploadedFile || !apiKey) return;
		isTranscribing = true;
		errorMessage = '';
		uploadedWords = [];

		try {
			localStorage.setItem('openai_api_key', apiKey);
			const formData = new FormData();
			formData.append('file', uploadedFile, uploadedFile.name);
			formData.append('model', 'whisper-1');
			formData.append('response_format', 'verbose_json');
			formData.append('timestamp_granularities[]', 'word');

			const resp = await fetch('https://api.openai.com/v1/audio/transcriptions', {
				method: 'POST',
				headers: { Authorization: `Bearer ${apiKey}` },
				body: formData
			});

			if (!resp.ok) {
				const err = await resp.json().catch(() => ({}));
				throw new Error((err as { error?: { message?: string } }).error?.message ?? `HTTP ${resp.status}`);
			}

			const data = (await resp.json()) as {
				words?: { word: string; start: number; end: number; probability?: number }[];
				segments?: { text: string; avg_logprob: number }[];
			};

			if (data.words && data.words.length > 0) {
				uploadedWords = data.words.map((w) => ({
					word: w.word,
					confidence: Math.min(1, Math.max(0, w.probability ?? DEFAULT_WHISPER_WORD_PROBABILITY)),
					start: w.start,
					end: w.end
				}));
			} else if (data.segments) {
				for (const seg of data.segments) {
					const conf = Math.min(1, Math.max(0, Math.exp(seg.avg_logprob ?? DEFAULT_WHISPER_AVG_LOGPROB)));
					seg.text
						.trim()
						.split(/\s+/)
						.filter(Boolean)
						.forEach((w) => uploadedWords.push({ word: w, confidence: conf }));
				}
				uploadedWords = [...uploadedWords];
			}
		} catch (err: unknown) {
			errorMessage = err instanceof Error ? err.message : 'Transcription failed.';
		} finally {
			isTranscribing = false;
		}
	}

	async function saveUpload() {
		if (!uploadedFile) return;
		const audioUrl = URL.createObjectURL(uploadedFile);
		const id = crypto.randomUUID();
		recordings.update((recs) => [
			...recs,
			{
				id,
				name: recordingName.trim() || uploadedFile!.name.replace(/\.[^.]+$/, ''),
				audioUrl,
				words: uploadedWords,
				createdAt: new Date().toISOString()
			}
		]);
		currentRecordingId.set(id);
		goto('/playback');
	}

	// ── Cleanup ───────────────────────────────────────────────────────────────
	onDestroy(() => {
		cancelAnimationFrame(animFrameId);
		if (durationTimer) clearInterval(durationTimer);
		if (isRecording) {
			mediaRecorder?.stop();
			recognition?.stop();
		}
	});

	function formatDuration(s: number): string {
		const m = Math.floor(s / 60);
		const sec = s % 60;
		return `${m}:${String(sec).padStart(2, '0')}`;
	}
</script>

<div class="page">
	<h1>Record / Upload</h1>

	<!-- Tab switcher -->
	<div class="tabs">
		<button class:active={activeTab === 'record'} onclick={() => (activeTab = 'record')}>
			🎙 Record
		</button>
		<button class:active={activeTab === 'upload'} onclick={() => (activeTab = 'upload')}>
			📁 Upload
		</button>
	</div>

	{#if errorMessage}
		<div class="alert error">{errorMessage}</div>
	{/if}

	<!-- ── RECORD TAB ──────────────────────────────────────────────────────── -->
	{#if activeTab === 'record'}
		<div class="panel">
			{#if !hasSpeechSupport}
				<div class="alert warn">
					ℹ️ Your browser does not support the Web Speech API. Audio will be recorded but
					transcription will not be available. Use Chrome or Edge for full support.
				</div>
			{/if}

			<!-- Waveform canvas -->
			<div class="canvas-wrapper">
				<canvas bind:this={canvasEl} width="820" height="80" class="waveform"></canvas>
				{#if !isRecording}
					<div class="canvas-placeholder">Waveform will appear here while recording</div>
				{/if}
			</div>

			<!-- Controls -->
			<div class="rec-controls">
				{#if !isRecording}
					<button class="btn primary large" onclick={startRecording}>⏺ Start Recording</button>
				{:else}
					<div class="recording-indicator">
						<span class="dot"></span>
						<span>Recording — {formatDuration(recordingDuration)}</span>
					</div>
					<button class="btn danger large" onclick={stopRecording}>⏹ Stop</button>
				{/if}
			</div>

			<!-- Live transcript -->
			{#if isRecording || finalWords.length > 0}
				<div class="transcript-box">
					<div class="transcript-label">Live transcript</div>
					<div class="word-flow">
						{#each finalWords as w}
							<span class="word" style={confidenceStyle(w.confidence)}>{w.word}</span>
						{/each}
						{#if interimText}
							<span class="word interim">{interimText}</span>
						{/if}
					</div>
				</div>
			{/if}

			<!-- Save -->
			{#if !isRecording && finalWords.length > 0}
				<div class="save-row">
					<input
						type="text"
						placeholder="Recording name (optional)"
						bind:value={recordingName}
						class="name-input"
					/>
					<button class="btn primary" onclick={saveRecording}>💾 Save &amp; go to Playback</button>
				</div>
			{/if}
		</div>
	{/if}

	<!-- ── UPLOAD TAB ──────────────────────────────────────────────────────── -->
	{#if activeTab === 'upload'}
		<div class="panel">
			<label class="file-label">
				<span>Choose audio file</span>
				<input
					type="file"
					accept="audio/*"
					class="file-input"
					onchange={handleFileSelect}
				/>
			</label>

			{#if uploadedFile}
				<div class="file-info">
					<strong>{uploadedFile.name}</strong>
					({(uploadedFile.size / 1024).toFixed(1)} KB)
				</div>

				<!-- OpenAI API key for transcription -->
				<details class="api-section">
					<summary>Transcribe with OpenAI Whisper (optional)</summary>
					<div class="api-inner">
						<p class="hint">
							Enter your <a href="https://platform.openai.com/api-keys" target="_blank"
								>OpenAI API key</a
							> to get word-level confidence transcription. The key is stored only in your browser.
						</p>
						<div class="api-row">
							<input
								type="password"
								placeholder="sk-..."
								bind:value={apiKey}
								class="name-input"
							/>
							<button
								class="btn primary"
								onclick={transcribeUpload}
								disabled={!apiKey || isTranscribing}
							>
								{isTranscribing ? '⏳ Transcribing…' : '✨ Transcribe'}
							</button>
						</div>
					</div>
				</details>

				<!-- Transcript preview -->
				{#if uploadedWords.length > 0}
					<div class="transcript-box">
						<div class="transcript-label">Transcription preview</div>
						<div class="word-flow">
							{#each uploadedWords as w}
								<span class="word" style={confidenceStyle(w.confidence)}>{w.word}</span>
							{/each}
						</div>
					</div>
				{/if}

				<!-- Save -->
				<div class="save-row">
					<input
						type="text"
						placeholder="Recording name (optional)"
						bind:value={recordingName}
						class="name-input"
					/>
					<button class="btn primary" onclick={saveUpload}>💾 Save &amp; go to Playback</button>
				</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	.page h1 {
		font-size: 1.6rem;
		font-weight: 800;
		margin-bottom: 1.25rem;
	}

	.tabs {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 1.25rem;
	}

	.tabs button {
		padding: 0.45rem 1.1rem;
		border: 1px solid #cbd5e1;
		background: white;
		border-radius: 8px;
		font-size: 0.95rem;
		cursor: pointer;
		transition: background 0.15s, color 0.15s, border-color 0.15s;
	}

	.tabs button.active {
		background: #1e293b;
		color: white;
		border-color: #1e293b;
	}

	.panel {
		background: white;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		padding: 1.5rem;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.alert {
		padding: 0.75rem 1rem;
		border-radius: 8px;
		font-size: 0.9rem;
		line-height: 1.5;
	}
	.alert.error { background: #fee2e2; color: #b91c1c; }
	.alert.warn  { background: #fef9c3; color: #854d0e; }

	.canvas-wrapper {
		position: relative;
		background: #f1f5f9;
		border-radius: 8px;
		overflow: hidden;
		height: 80px;
	}

	.waveform {
		display: block;
		width: 100%;
		height: 100%;
	}

	.canvas-placeholder {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		color: #94a3b8;
		font-size: 0.85rem;
		pointer-events: none;
	}

	.rec-controls {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.recording-indicator {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.95rem;
		font-weight: 600;
		color: #dc2626;
	}

	.dot {
		width: 12px;
		height: 12px;
		background: #dc2626;
		border-radius: 50%;
		animation: pulse 1s ease-in-out infinite;
	}

	@keyframes pulse {
		0%, 100% { opacity: 1; transform: scale(1); }
		50%       { opacity: 0.4; transform: scale(0.8); }
	}

	.transcript-box {
		border: 1px solid #e2e8f0;
		border-radius: 8px;
		padding: 1rem;
		background: #f8fafc;
	}

	.transcript-label {
		font-size: 0.75rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: #64748b;
		margin-bottom: 0.6rem;
	}

	.word-flow {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		line-height: 1.8;
	}

	.word {
		padding: 0.15rem 0.45rem;
		border-radius: 4px;
		font-size: 1rem;
	}

	.word.interim {
		background: #f1f5f9;
		color: #94a3b8;
		font-style: italic;
	}

	.save-row {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
		align-items: center;
	}

	.name-input {
		flex: 1;
		min-width: 180px;
		padding: 0.5rem 0.8rem;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		font-size: 0.95rem;
		outline: none;
		transition: border-color 0.15s;
	}
	.name-input:focus { border-color: #3b82f6; }

	.btn {
		padding: 0.5rem 1.1rem;
		border: none;
		border-radius: 8px;
		font-size: 0.95rem;
		font-weight: 600;
		cursor: pointer;
		transition: opacity 0.15s, transform 0.1s;
		white-space: nowrap;
	}
	.btn:disabled { opacity: 0.5; cursor: not-allowed; }
	.btn:not(:disabled):active { transform: scale(0.97); }
	.btn.primary { background: #3b82f6; color: white; }
	.btn.primary:not(:disabled):hover { background: #2563eb; }
	.btn.danger  { background: #ef4444; color: white; }
	.btn.danger:not(:disabled):hover  { background: #dc2626; }
	.btn.large   { font-size: 1rem; padding: 0.65rem 1.4rem; }

	.file-label {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		font-size: 0.9rem;
		font-weight: 600;
		color: #475569;
	}

	.file-input {
		font-size: 0.9rem;
		padding: 0.4rem 0;
	}

	.file-info {
		font-size: 0.9rem;
		color: #475569;
		background: #f1f5f9;
		padding: 0.5rem 0.75rem;
		border-radius: 6px;
	}

	.api-section {
		border: 1px solid #e2e8f0;
		border-radius: 8px;
		overflow: hidden;
	}

	.api-section summary {
		padding: 0.6rem 0.9rem;
		font-size: 0.9rem;
		font-weight: 600;
		cursor: pointer;
		background: #f8fafc;
		user-select: none;
	}

	.api-inner {
		padding: 0.75rem 0.9rem;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}

	.hint {
		font-size: 0.85rem;
		color: #64748b;
		line-height: 1.5;
	}

	.hint a { color: #3b82f6; }

	.api-row {
		display: flex;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
</style>
