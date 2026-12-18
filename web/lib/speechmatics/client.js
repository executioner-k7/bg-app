import { SAMPLE_RATE, startMicCapture } from "./pcm-worklet";

const RT_URL = "wss://global.rt.speechmatics.com/v2";

export const DEFAULT_TRANSCRIPTION_CONFIG = {
  language: "en",
  enable_partials: true,
  max_delay: 1,
  operating_point: "enhanced",
};

/** Turn an AddTranscript `results` array into plain text. */
export function resultsToText(results = []) {
  let text = "";
  for (const r of results) {
    const content = r.alternatives?.[0]?.content;
    if (!content) continue;
    text += r.type === "punctuation" || !text ? content : " " + content;
  }
  return text;
}

async function fetchTemporaryKey(tokenEndpoint) {
  const res = await fetch(tokenEndpoint, { method: "POST" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to get token");
  return data.key;
}

/**
 * Streams microphone audio to Speechmatics realtime and reports results via callbacks:
 * onStarted, onPartial(text), onFinal(text), onError(message), onClose().
 */
export class SpeechmaticsRealtime {
  constructor({
    tokenEndpoint = "/api/speechmatics-token",
    transcriptionConfig = {},
    ...handlers
  } = {}) {
    this.tokenEndpoint = tokenEndpoint;
    this.config = { ...DEFAULT_TRANSCRIPTION_CONFIG, ...transcriptionConfig };
    this.handlers = handlers;
    this.ws = null;
    this.stream = null;
    this.capture = null;
    this.closed = true;
  }

  async start() {
    this.closed = false;
    try {
      const key = await fetchTemporaryKey(this.tokenEndpoint);
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      const ws = new WebSocket(`${RT_URL}?jwt=${key}`);
      ws.binaryType = "arraybuffer";
      this.ws = ws;

      ws.onopen = () =>
        ws.send(
          JSON.stringify({
            message: "StartRecognition",
            audio_format: { type: "raw", encoding: "pcm_s16le", sample_rate: SAMPLE_RATE },
            transcription_config: this.config,
          })
        );
      ws.onmessage = (ev) => this.#handleMessage(JSON.parse(ev.data));
      ws.onerror = () => this.#fail("WebSocket error");
      ws.onclose = () => this.#cleanup();
    } catch (e) {
      this.#fail(e.message);
    }
  }

  /** Gracefully end: flush remaining transcripts, then close. */
  stop() {
    this.capture?.stop();
    this.capture = null;
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ message: "EndOfStream", last_seq_no: 0 }));
      setTimeout(() => this.#cleanup(), 3000);
    } else {
      this.#cleanup();
    }
  }

  async #handleMessage(msg) {
    const h = this.handlers;
    switch (msg.message) {
      case "RecognitionStarted":
        this.capture = await startMicCapture(this.stream, (chunk) => {
          if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(chunk);
        });
        h.onStarted?.();
        break;
      case "AddPartialTranscript":
        h.onPartial?.(msg.metadata.transcript);
        break;
      case "AddTranscript":
        h.onFinal?.(resultsToText(msg.results));
        break;
      case "Error":
        this.#fail(`${msg.type}: ${msg.reason}`);
        break;
      case "EndOfTranscript":
        this.#cleanup();
        break;
    }
  }

  #fail(message) {
    this.handlers.onError?.(message);
    this.#cleanup();
  }

  #cleanup() {
    if (this.closed) return;
    this.closed = true;
    this.capture?.stop();
    this.capture = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) this.ws.close();
    this.ws = null;
    this.handlers.onClose?.();
  }
}
