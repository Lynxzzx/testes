"use client";

export type BrowserTranscribeProgress = {
  phase: "decoding" | "loading" | "transcribing";
  percent?: number;
};

type AsrCallable = (
  audio: Float32Array,
  options?: {
    language?: string;
    task?: string;
    chunk_length_s?: number;
    stride_length_s?: number;
    return_timestamps?: boolean;
  }
) => Promise<{ text?: string } | Array<{ text?: string }>>;

const MODEL_ID = "onnx-community/whisper-tiny";
const TARGET_SAMPLE_RATE = 16000;

let cachedTranscriberPromise: Promise<AsrCallable> | null = null;

async function decodeBlobToMono16k(file: Blob): Promise<Float32Array> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx || typeof OfflineAudioContext === "undefined") {
    throw new Error(
      "Seu navegador não suporta decodificar arquivos de áudio localmente. Use o botão \"Gravar resumo falando\" ou cole o texto."
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const audioCtx = new AudioCtx();
  let decoded: AudioBuffer;
  try {
    decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
  } catch {
    throw new Error(
      "Este navegador não conseguiu abrir esse formato de áudio (ex.: .ogg no Safari/iPhone). Grave um resumo falando ao vivo, converta para .mp3/.m4a ou cole o texto."
    );
  } finally {
    void audioCtx.close().catch(() => {});
  }

  if (!decoded.duration || decoded.duration <= 0) {
    throw new Error("O arquivo de áudio parece estar vazio.");
  }

  const frameCount = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
  const offlineCtx = new OfflineAudioContext(1, frameCount, TARGET_SAMPLE_RATE);
  const source = offlineCtx.createBufferSource();
  source.buffer = decoded;
  source.connect(offlineCtx.destination);
  source.start(0);

  const rendered = await offlineCtx.startRendering();
  return new Float32Array(rendered.getChannelData(0));
}

async function getWhisperTranscriber(
  onProgress?: (info: BrowserTranscribeProgress) => void
): Promise<AsrCallable> {
  if (!cachedTranscriberPromise) {
    cachedTranscriberPromise = (async () => {
      const transformers = await import("@huggingface/transformers");
      const { pipeline, env } = transformers;

      env.allowLocalModels = false;
      env.useBrowserCache = true;

      const progressCallback = (ev: { status?: string; progress?: number }) => {
        if (ev?.status === "progress" && typeof ev.progress === "number") {
          onProgress?.({
            phase: "loading",
            percent: Math.min(100, Math.max(0, Math.round(ev.progress))),
          });
        }
      };

      const instance = await pipeline("automatic-speech-recognition", MODEL_ID, {
        dtype: "q8",
        device: "wasm",
        progress_callback: progressCallback,
      });

      return instance as unknown as AsrCallable;
    })().catch((err) => {
      cachedTranscriberPromise = null;
      throw err;
    });
  }

  return cachedTranscriberPromise;
}

/**
 * Transcreve um arquivo de áudio diretamente no navegador via Whisper Tiny (ONNX/WASM),
 * gratuito e sem enviar o áudio para provedores pagos.
 * O pacote é carregado sob demanda via dynamic import (zero impacto no bundle inicial).
 */
export async function transcribeAudioInBrowser(
  file: Blob,
  onProgress?: (info: BrowserTranscribeProgress) => void
): Promise<string> {
  onProgress?.({ phase: "decoding" });
  const pcm16k = await decodeBlobToMono16k(file);

  onProgress?.({ phase: "loading", percent: 0 });
  const transcriber = await getWhisperTranscriber(onProgress);

  onProgress?.({ phase: "transcribing" });
  const result = await transcriber(pcm16k, {
    language: "portuguese",
    task: "transcribe",
    chunk_length_s: 30,
    stride_length_s: 5,
    return_timestamps: false,
  });

  const text = Array.isArray(result)
    ? result.map((r) => r.text ?? "").join(" ").trim()
    : (result?.text ?? "").trim();

  if (!text) {
    throw new Error("Não foi possível identificar fala nesse áudio.");
  }

  return text;
}
