<script lang="ts">
	import { page } from '$app/stores';

	let { children } = $props();
</script>

<svelte:head>
	<title>AutoTranscription Copilot</title>
</svelte:head>

<nav class="navbar">
	<a href="/" class="brand">🎙 AutoTranscription Copilot</a>
	<div class="nav-links">
		<a href="/record" class:active={$page.url.pathname === '/record'}>Record / Upload</a>
		<a href="/playback" class:active={$page.url.pathname === '/playback'}>Playback</a>
	</div>
</nav>

<main class="content">
	{@render children()}
</main>

<style>
	:global(*) {
		box-sizing: border-box;
		margin: 0;
		padding: 0;
	}

	:global(body) {
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, sans-serif;
		background: #f8fafc;
		color: #0f172a;
		min-height: 100vh;
	}

	.navbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 2rem;
		height: 60px;
		background: #1e293b;
		color: white;
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
		position: sticky;
		top: 0;
		z-index: 100;
	}

	.brand {
		font-size: 1.15rem;
		font-weight: 700;
		color: white;
		text-decoration: none;
		letter-spacing: -0.01em;
	}

	.nav-links {
		display: flex;
		gap: 0.5rem;
	}

	.nav-links a {
		color: #94a3b8;
		text-decoration: none;
		padding: 0.4rem 0.9rem;
		border-radius: 6px;
		font-size: 0.95rem;
		transition: background 0.15s, color 0.15s;
	}

	.nav-links a:hover {
		background: #334155;
		color: white;
	}

	.nav-links a.active {
		background: #3b82f6;
		color: white;
	}

	.content {
		max-width: 900px;
		margin: 0 auto;
		padding: 2rem 1.5rem;
	}
</style>
