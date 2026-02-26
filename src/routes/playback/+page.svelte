<script lang="ts">
	import { recordings, currentRecordingId } from '$lib/stores/recordings';
	import type { Recording, TranscriptionWord } from '$lib/types';

	let { data } = $props();

	const DEMO_RECORDING: Recording = {
		id: 'demo',
		name: 'Demo Recording',
		// Silent 44-byte WAV placeholder — just enough for the <audio> element to render
		audioUrl: 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
		words: [
			{ word: 'The', confidence: 0.96, start: 0.0, end: 0.3 },
			{ word: 'quick', confidence: 0.91, start: 0.35, end: 0.7 },
			{ word: 'brown', confidence: 0.78, start: 0.75, end: 1.1 },
			{ word: 'fox', confidence: 0.72, start: 1.15, end: 1.4 },
			{ word: 'jumps', confidence: 0.61, start: 1.5, end: 1.9 },
			{ word: 'over', confidence: 0.55, start: 2.0, end: 2.3 },
			{ word: 'the', confidence: 0.48, start: 2.35, end: 2.5 },
			{ word: 'lazy', confidence: 0.38, start: 2.55, end: 2.9 },
			{ word: 'dog.', confidence: 0.28, start: 3.0, end: 3.4 },
			{ word: 'It', confidence: 0.92, start: 3.8, end: 3.95 },
			{ word: 'then', confidence: 0.87, start: 4.0, end: 4.3 },
			{ word: 'sprinted', confidence: 0.82, start: 4.35, end: 4.9 },
			{ word: 'away', confidence: 0.69, start: 5.0, end: 5.3 },
			{ word: 'quickly', confidence: 0.44, start: 5.4, end: 5.9 },
			{ word: 'into', confidence: 0.93, start: 6.0, end: 6.25 },
			{ word: 'the', confidence: 0.88, start: 6.3, end: 6.45 },
			{ word: 'dark', confidence: 0.58, start: 6.5, end: 6.8 },
			{ word: 'forest', confidence: 0.31, start: 6.85, end: 7.2 },
			{ word: 'nearby.', confidence: 0.74, start: 7.3, end: 7.9 }
		],
		createdAt: new Date().toISOString()
	};

	// ── State ─────────────────────────────────────────────────────────────────
	let selected = $state<Recording | null>(null);
	let currentTime = $state(0);
	let audioEl = $state<HTMLAudioElement | null>(null);

	// ── Pick the recording to show ─────────────────────────────────────────────
	$effect(() => {
		if (data.demo) {
			selected = DEMO_RECORDING;
			return;
		}
		const recs = $recordings; // evaluated every time the store changes
		const id = $currentRecordingId;
		if (id) {
			selected = recs.find((r) => r.id === id) ?? recs[recs.length - 1] ?? null;
		} else {
			selected = recs[recs.length - 1] ?? null;
		}
	});

	function selectRecording(rec: Recording) {
		selected = rec;
		currentRecordingId.set(rec.id);
		currentTime = 0;
	}

	function deleteRecording(id: string) {
		recordings.update((recs) => {
			const next = recs.filter((r) => r.id !== id);
			if (selected?.id === id) {
				selected = next[next.length - 1] ?? null;
				currentRecordingId.set(selected?.id ?? null);
			}
			return next;
		});
	}

	function onTimeUpdate(e: Event) {
		currentTime = (e.target as HTMLAudioElement).currentTime;
	}

	// ── Confidence styling ────────────────────────────────────────────────────
	function wordStyle(w: TranscriptionWord, isCurrent: boolean): string {
		let bg: string;
		let color: string;
		if (w.confidence >= 0.85)     { bg = '#dcfce7'; color = '#15803d'; }
		else if (w.confidence >= 0.65) { bg = '#fef9c3'; color = '#854d0e'; }
		else if (w.confidence >= 0.45) { bg = '#ffedd5'; color = '#c2410c'; }
		else                           { bg = '#fee2e2'; color = '#b91c1c'; }

		const outline = isCurrent ? `outline:2px solid ${color};outline-offset:1px;` : '';
		return `background:${bg};color:${color};${outline}`;
	}

	function isCurrentWord(w: TranscriptionWord): boolean {
		if (w.start === undefined || w.end === undefined) return false;
		return currentTime >= w.start && currentTime <= w.end;
	}

	function confidenceLabel(conf: number): string {
		if (conf >= 0.85) return 'High';
		if (conf >= 0.65) return 'Good';
		if (conf >= 0.45) return 'Medium';
		return 'Low';
	}

	function formatDate(iso: string): string {
		return new Date(iso).toLocaleString();
	}
</script>

<div class="page">
	<h1>Playback</h1>

	{#if $recordings.length === 0 && !data.demo}
		<div class="empty">
			<span class="empty-icon">🎙</span>
			<p>No recordings yet.</p>
			<a href="/record" class="btn primary">Go to Record / Upload</a>
		</div>
	{:else}
		<div class="layout">
			<!-- Sidebar: recording list -->
			<aside class="sidebar">
				<div class="sidebar-header">Recordings</div>
				{#each $recordings as rec}
					<div
						class="rec-item"
						class:active={selected?.id === rec.id}
						role="button"
						tabindex="0"
						onclick={() => selectRecording(rec)}
						onkeydown={(e) => e.key === 'Enter' && selectRecording(rec)}
					>
						<div class="rec-name">{rec.name}</div>
						<div class="rec-meta">
							{rec.words.length} words • {formatDate(rec.createdAt).split(',')[0]}
						</div>
						<button
							class="del-btn"
							title="Delete"
							onclick={(e) => { e.stopPropagation(); deleteRecording(rec.id); }}
						>✕</button>
					</div>
				{/each}
				<a href="/record" class="btn-new">+ New recording</a>
			</aside>

			<!-- Main: player + transcript -->
			<section class="main">
				{#if selected}
					<div class="player-card">
						<div class="player-title">{selected.name}</div>
						<!-- svelte-ignore a11y_media_has_caption -->
						<audio
							bind:this={audioEl}
							src={selected.audioUrl}
							controls
							class="audio-player"
							ontimeupdate={onTimeUpdate}
						></audio>
					</div>

					<!-- Legend -->
					<div class="legend">
						<span class="legend-label">Confidence:</span>
						<span class="chip high">High ≥ 85%</span>
						<span class="chip good">Good ≥ 65%</span>
						<span class="chip medium">Medium ≥ 45%</span>
						<span class="chip low">Low &lt; 45%</span>
					</div>

					<!-- Transcript -->
					{#if selected.words.length === 0}
						<div class="no-transcript">
							<p>No transcription available for this recording.</p>
							<p class="hint">
								To get transcription, use the Record tab with Chrome/Edge, or upload a file and
								transcribe with OpenAI Whisper.
							</p>
						</div>
					{:else}
						<div class="transcript-card">
							<div class="transcript-header">Transcription</div>
							<div class="word-flow">
								{#each selected.words as w}
									{@const current = isCurrentWord(w)}
									<span
										class="word"
										class:current
										title="{confidenceLabel(w.confidence)} confidence: {(w.confidence * 100).toFixed(0)}%"
										style={wordStyle(w, current)}
									>{w.word}</span>
								{/each}
							</div>
						</div>

						<!-- Stats -->
						<div class="stats">
							{#each ['High', 'Good', 'Medium', 'Low'] as level, i}
								{@const thresholds = [0.85, 0.65, 0.45, 0]}
								{@const count = selected.words.filter((w) => {
									if (i === 0) return w.confidence >= 0.85;
									if (i === 1) return w.confidence >= 0.65 && w.confidence < 0.85;
									if (i === 2) return w.confidence >= 0.45 && w.confidence < 0.65;
									return w.confidence < 0.45;
								}).length}
								<div class="stat-item">
									<span class="stat-dot dot-{level.toLowerCase()}"></span>
									<span>{level}: {count}</span>
								</div>
							{/each}
						</div>
					{/if}
				{/if}
			</section>
		</div>
	{/if}
</div>

<style>
	.page h1 {
		font-size: 1.6rem;
		font-weight: 800;
		margin-bottom: 1.25rem;
	}

	/* ── Empty state ──────────────────────────────────── */
	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		padding: 4rem 2rem;
		text-align: center;
		color: #64748b;
	}

	.empty-icon { font-size: 3rem; }

	.empty p {
		font-size: 1.05rem;
		font-weight: 500;
	}

	/* ── Layout ───────────────────────────────────────── */
	.layout {
		display: grid;
		grid-template-columns: 240px 1fr;
		gap: 1.25rem;
		align-items: start;
	}

	@media (max-width: 640px) {
		.layout { grid-template-columns: 1fr; }
	}

	/* ── Sidebar ──────────────────────────────────────── */
	.sidebar {
		background: white;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		overflow: hidden;
	}

	.sidebar-header {
		padding: 0.65rem 1rem;
		font-size: 0.75rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: #64748b;
		background: #f8fafc;
		border-bottom: 1px solid #e2e8f0;
	}

	.rec-item {
		position: relative;
		padding: 0.7rem 1rem;
		border-bottom: 1px solid #f1f5f9;
		cursor: pointer;
		transition: background 0.12s;
	}

	.rec-item:hover  { background: #f8fafc; }
	.rec-item.active { background: #eff6ff; }

	.rec-name {
		font-size: 0.9rem;
		font-weight: 600;
		color: #0f172a;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		padding-right: 1.5rem;
	}

	.rec-meta {
		font-size: 0.75rem;
		color: #94a3b8;
		margin-top: 0.15rem;
	}

	.del-btn {
		position: absolute;
		top: 50%;
		right: 0.5rem;
		transform: translateY(-50%);
		background: none;
		border: none;
		color: #cbd5e1;
		cursor: pointer;
		font-size: 0.8rem;
		padding: 0.2rem 0.3rem;
		border-radius: 4px;
		transition: color 0.12s;
	}
	.del-btn:hover { color: #ef4444; }

	.btn-new {
		display: block;
		padding: 0.6rem 1rem;
		font-size: 0.9rem;
		font-weight: 600;
		color: #3b82f6;
		text-decoration: none;
		text-align: center;
		transition: background 0.12s;
	}
	.btn-new:hover { background: #f0f9ff; }

	/* ── Main area ────────────────────────────────────── */
	.main {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.player-card {
		background: white;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		padding: 1.25rem;
	}

	.player-title {
		font-size: 1.05rem;
		font-weight: 700;
		color: #0f172a;
		margin-bottom: 0.75rem;
	}

	.audio-player {
		width: 100%;
		border-radius: 8px;
	}

	/* ── Legend ───────────────────────────────────────── */
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.85rem;
	}

	.legend-label {
		font-weight: 600;
		color: #64748b;
	}

	.chip {
		padding: 0.2rem 0.65rem;
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 600;
	}
	.chip.high   { background: #dcfce7; color: #15803d; }
	.chip.good   { background: #fef9c3; color: #854d0e; }
	.chip.medium { background: #ffedd5; color: #c2410c; }
	.chip.low    { background: #fee2e2; color: #b91c1c; }

	/* ── Transcript card ──────────────────────────────── */
	.transcript-card {
		background: white;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		padding: 1.25rem;
	}

	.transcript-header {
		font-size: 0.75rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: #64748b;
		margin-bottom: 0.75rem;
	}

	.word-flow {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		line-height: 1.9;
	}

	.word {
		padding: 0.15rem 0.45rem;
		border-radius: 4px;
		font-size: 1rem;
		cursor: default;
		transition: outline 0.1s;
	}

	.word.current {
		font-weight: 700;
	}

	/* ── No transcript ────────────────────────────────── */
	.no-transcript {
		background: white;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		padding: 1.25rem;
		color: #64748b;
	}

	.no-transcript .hint {
		font-size: 0.85rem;
		margin-top: 0.4rem;
	}

	/* ── Stats ────────────────────────────────────────── */
	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		font-size: 0.85rem;
		color: #475569;
	}

	.stat-item {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.stat-dot {
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}
	.stat-dot.dot-high   { background: #16a34a; }
	.stat-dot.dot-good   { background: #ca8a04; }
	.stat-dot.dot-medium { background: #ea580c; }
	.stat-dot.dot-low    { background: #dc2626; }

	/* ── Shared button ────────────────────────────────── */
	.btn {
		padding: 0.5rem 1.1rem;
		border: none;
		border-radius: 8px;
		font-size: 0.95rem;
		font-weight: 600;
		cursor: pointer;
		text-decoration: none;
		display: inline-block;
	}
	.btn.primary { background: #3b82f6; color: white; }
	.btn.primary:hover { background: #2563eb; }
</style>
