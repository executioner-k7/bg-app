export const SAMPLE_RATE = 16000;

const WORKLET_SOURCE = `
class PCM extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0][0];
    if (ch) {
      const out = new Int16Array(ch.length);
      for (let i = 0; i < ch.length; i++) {
        const s = Math.max(-1, Math.min(1, ch[i]));
        out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      this.port.postMessage(out.buffer, [out.buffer]);
    }
    return true;
  }
}
registerProcessor("pcm-processor", PCM);
`;

/** Captures the mic and calls onChunk(ArrayBuffer of pcm_s16le) for each block. */
export async function startMicCapture(stream, onChunk) {
  const ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
  const url = URL.createObjectURL(
    new Blob([WORKLET_SOURCE], { type: "application/javascript" })
  );
  await ctx.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);

  const source = ctx.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(ctx, "pcm-processor");
  node.port.onmessage = (e) => onChunk(e.data);
  source.connect(node);

  return {
    stop() {
      node.disconnect();
      source.disconnect();
      ctx.close().catch(() => {});
    },
  };
}
