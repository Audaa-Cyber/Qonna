# Voice setup

## Server configuration

Set `ADDIS_API_KEY` in the local server environment or deployment secret manager. Never use a `NEXT_PUBLIC_` prefix and never commit the key.

## Current flow

1. Browser requests an Addis Scribe session from `/api/voice/session`, passing the selected language explicitly.
2. Browser captures microphone audio and streams PCM frames to the provider WebSocket.
3. QONNA detects the end of an utterance and submits the transcript, selected language, conversation history, farm profile, weather and area intelligence to `/api/voice/stream`.
4. Addis AI generates the response. Amharic and Afaan Oromoo use configured speech voices. English follows the translation/browser-speech path.
5. If live Scribe returns 429, the browser uses MediaRecorder to capture one utterance and submits it to `/api/voice/turn` for file transcription, chat and speech.
6. If realtime TTS setup fails, `/api/voice/stream` falls back to REST voice generation.
7. Separately, chat messages offer on-demand read-aloud playback through `/api/voice/read-aloud`, which calls Addis AI REST voice generation and returns audio for the browser player.
8. The browser plays the reply and restarts listening while the voice session remains open.

The current design is turn-based streaming, not full-duplex interruption. Listening pauses while QONNA speaks. The dedicated voice modal uses the selected app language; its language selector is intentionally omitted to avoid a second, conflicting language setting.

## Languages

- Amharic: Scribe language code `am`; configured voice `am-hamen`.
- Afaan Oromoo: Scribe language code `om`; configured voice `om-bikila`.
- English: Scribe language code `en`; answer generation uses the provider's supported Amharic generation path followed by translation and browser speech where configured.

Provider voice IDs, language coverage and usage limits can change. Verify them in the Addis AI account before production deployment. Latest retest on 21 December 2026: Afaan Oromoo session-ticket request returned HTTP 200; the voice-stream route emitted text, four audio events and a done event; and the one-shot file route transcribed an Afaan Oromoo TTS-generated sample, returned an Afaan Oromoo answer and produced spoken audio. Human-speaker and real-device testing are still required.

## Browser requirements

- HTTPS (or localhost during development)
- Browser microphone permission
- Supported MediaDevices, WebSocket, AudioWorklet and audio playback APIs
- Reliable enough connectivity to stream audio

## Basic-phone limitation

This setup is for browser microphones. It does not let a farmer call QONNA from a feature phone. That requires a separate telephony/IVR integration and phone-network testing.
