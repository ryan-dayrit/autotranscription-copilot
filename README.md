# AutoTranscription Copilot

A SvelteKit web app that records or accepts uploaded audio and plays it back with auto-transcribed text, where each word is color-coded by confidence level.

## Features

- **Record** audio directly from your microphone with real-time waveform visualization and live transcription via the Web Speech API (Chrome/Edge)
- **Upload** any audio file and transcribe it using [OpenAI Whisper](https://platform.openai.com/docs/guides/speech-to-text) (bring your own API key — stored only in your browser)
- **Playback** page shows the audio player alongside the full transcript, where every word is color-coded:
  - 🟢 **High** ≥ 85% confidence
  - 🟡 **Good** ≥ 65% confidence
  - 🟠 **Medium** ≥ 45% confidence
  - 🔴 **Low** < 45% confidence
- Words with Whisper timing data are outlined as the audio plays

## Getting started

```sh
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser (Chrome or Edge recommended for full Web Speech API support).

## Notes

- Microphone recording transcription requires **Chrome or Edge**.
- For uploaded files, expand the *Transcribe with OpenAI Whisper* section and enter your OpenAI API key. The key is saved in `localStorage` and sent only to OpenAI.
- Recordings are held in memory for the current session; they are cleared on page refresh.

## Building

```sh
npm run build
npm run preview
```

> To deploy, install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

