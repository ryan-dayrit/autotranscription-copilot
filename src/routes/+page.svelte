<div class="home">
	<div class="hero">
		<h1>AutoTranscription Copilot</h1>
		<p>Record from your microphone or upload an audio file to get auto-transcribed text with
			<strong>color-coded confidence levels</strong> per word.</p>
	</div>

	<div class="cards">
		<a href="/record" class="card">
			<span class="icon">🎙</span>
			<h2>Record / Upload</h2>
			<p>Start a new recording from your microphone, or upload an existing audio file for transcription.</p>
			<span class="cta">Get started →</span>
		</a>
		<a href="/playback" class="card">
			<span class="icon">▶️</span>
			<h2>Playback</h2>
			<p>Listen to your saved recordings alongside their auto-transcribed text with confidence highlights.</p>
			<span class="cta">View recordings →</span>
		</a>
	</div>

	<div class="legend-preview">
		<h3>Confidence color scale</h3>
		<div class="legend-row">
			<span class="chip high">High ≥ 85%</span>
			<span class="chip good">Good ≥ 65%</span>
			<span class="chip medium">Medium ≥ 45%</span>
			<span class="chip low">Low &lt; 45%</span>
		</div>
	</div>
</div>

<style>
	.home {
		display: flex;
		flex-direction: column;
		gap: 2.5rem;
	}

	.hero h1 {
		font-size: 2rem;
		font-weight: 800;
		color: #0f172a;
		margin-bottom: 0.6rem;
	}

	.hero p {
		font-size: 1.05rem;
		color: #475569;
		max-width: 540px;
		line-height: 1.6;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: 1.25rem;
	}

	.card {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		background: white;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		padding: 1.75rem;
		text-decoration: none;
		color: inherit;
		transition: box-shadow 0.18s, border-color 0.18s, transform 0.18s;
	}

	.card:hover {
		box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
		border-color: #3b82f6;
		transform: translateY(-2px);
	}

	.card .icon {
		font-size: 2rem;
		line-height: 1;
	}

	.card h2 {
		font-size: 1.2rem;
		font-weight: 700;
		color: #0f172a;
		margin-top: 0.25rem;
	}

	.card p {
		font-size: 0.9rem;
		color: #64748b;
		line-height: 1.5;
	}

	.card .cta {
		margin-top: auto;
		padding-top: 0.75rem;
		font-size: 0.9rem;
		font-weight: 600;
		color: #3b82f6;
	}

	.legend-preview {
		background: white;
		border: 1px solid #e2e8f0;
		border-radius: 12px;
		padding: 1.25rem 1.75rem;
	}

	.legend-preview h3 {
		font-size: 0.9rem;
		font-weight: 600;
		color: #64748b;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		margin-bottom: 0.75rem;
	}

	.legend-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	.chip {
		padding: 0.25rem 0.75rem;
		border-radius: 999px;
		font-size: 0.85rem;
		font-weight: 600;
	}

	.chip.high   { background: #dcfce7; color: #15803d; }
	.chip.good   { background: #fef9c3; color: #854d0e; }
	.chip.medium { background: #ffedd5; color: #c2410c; }
	.chip.low    { background: #fee2e2; color: #b91c1c; }
</style>
