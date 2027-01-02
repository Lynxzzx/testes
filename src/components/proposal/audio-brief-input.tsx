"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Paperclip, Square } from "lucide-react";
import { toast } from "sonner";
import { transcribeAudioInBrowser } from "@/lib/browser-transcribe";
import { cn } from "@/lib/utils";

type SpeechRecognitionErrorEventLike = {
  error?: string;
};

type SpeechRecognitionResultEventLike = {
  resultIndex?: number;
  results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const FATAL_SPEECH_ERRORS = new Set([
  "network",
  "service-not-allowed",
  "audio-capture",
  "language-not-supported",
]);

export function AudioBriefInput({
  onBriefReady,
  disabled,
}: {
  onBriefReady: (data: { brief: string; clientName?: string }) => void;
  disabled?: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const speechRef = useRef<SpeechRecognitionLike | null>(null);
  const confirmedTranscriptRef = useRef("");
  const interimTranscriptRef = useRef("");
  const recordingRef = useRef(false);
  const recordingModeRef = useRef<"speech" | "media" | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef(0);

  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [liveText, setLiveText] = useState("");
  const [statusLabel, setStatusLabel] = useState<string | null>(null);

  const busy = statusLabel !== null;

  function clearTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function startTimer() {
    clearTimer();
    startedAtRef.current = Date.now();
    setElapsed(0);
    timerRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 300);
  }

  function cleanupAll() {
    recordingRef.current = false;
    recordingModeRef.current = null;
    clearTimer();
    try {
      if (speechRef.current) {
        speechRef.current.onend = null;
        speechRef.current.onerror = null;
        speechRef.current.stop();
      }
    } catch {}
    speechRef.current = null;
    try {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
    } catch {}
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  useEffect(() => {
    return () => cleanupAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function organizeTranscriptOnServer(transcript: string): Promise<void> {
    const clean = transcript.trim();
    if (clean.length < 5) {
      toast.error("Não consegui identificar fala suficiente. Tente falar mais perto do microfone ou cole o texto.");
      return;
    }

    setStatusLabel("Organizando briefing com IA…");
    try {
      const res = await fetch("/api/proposals/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: clean }),
      });
      const data = await res.json().catch(() => ({}));
      const finalBrief = (res.ok && (data.structuredBrief || data.transcript)) || clean;
      onBriefReady({
        brief: String(finalBrief).trim(),
        clientName: res.ok && data.clientName ? String(data.clientName) : undefined,
      });
      toast.success("Áudio transcrito e organizado! Revise e gere sua proposta.");
    } catch {
      onBriefReady({ brief: clean });
      toast.success("Áudio transcrito! Revise o texto e gere sua proposta.");
    }
  }

  async function sendAudioToServerOrBrowser(blob: Blob, fileName: string) {
    setStatusLabel("Transcrevendo áudio…");
    try {
      const form = new FormData();
      form.append("audio", blob, fileName);

      const res = await fetch("/api/proposals/transcribe", {
        method: "POST",
        body: form,
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        const finalText = (data.structuredBrief || data.transcript || "").trim();
        if (!finalText) {
          throw new Error("Não consegui entender fala neste áudio.");
        }
        onBriefReady({
          brief: finalText,
          clientName: data.clientName || undefined,
        });
        toast.success("Áudio transcrito e organizado! Revise e gere sua proposta.");
        return;
      }

      // Fallback gratuito automático no navegador quando servidor retornar browserFallback / 503
      if (data.browserFallback === true || res.status === 503) {
        const localTranscript = await transcribeAudioInBrowser(blob, (info) => {
          if (info.phase === "decoding") {
            setStatusLabel("Decodificando áudio…");
          } else if (info.phase === "loading") {
            const pct = typeof info.percent === "number" && info.percent > 0 ? `: ${info.percent}%` : "";
            setStatusLabel(`Preparando transcritor (1ª vez)${pct}…`);
          } else {
            setStatusLabel("Transcrevendo áudio…");
          }
        });
        await organizeTranscriptOnServer(localTranscript);
        return;
      }

      throw new Error(data.error ?? "Não foi possível transcrever o áudio.");
    } catch (err) {
      toast.error((err as Error).message || "Não foi possível transcrever o áudio agora.");
    } finally {
      setStatusLabel(null);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      return toast.error("O áudio deve ter no máximo 15 MB.");
    }
    await sendAudioToServerOrBrowser(file, file.name || "whatsapp-audio.ogg");
  }

  async function startMediaFallbackRecording() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setRecording(false);
      recordingRef.current = false;
      recordingModeRef.current = null;
      return toast.error("Seu navegador não liberou o microfone.");
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg", "audio/mp4"];
      const mimeType = preferred.find(
        (t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)
      );
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

      chunksRef.current = [];
      recordingModeRef.current = "media";
      recordingRef.current = true;
      setLiveText("");
      setRecording(true);
      startTimer();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const mime = recorder.mimeType || "audio/webm";
        const ext = mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        recorderRef.current = null;
        clearTimer();
        recordingRef.current = false;
        recordingModeRef.current = null;
        setRecording(false);
        await sendAudioToServerOrBrowser(blob, `resumo.${ext}`);
      };

      recorderRef.current = recorder;
      recorder.start();
    } catch {
      cleanupAll();
      setRecording(false);
      toast.error("Permita o uso do microfone para gravar o resumo do pedido.");
    }
  }

  function startSpeechInstance(SpeechCtor: new () => SpeechRecognitionLike) {
    const rec = new SpeechCtor();
    rec.lang = "pt-BR";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (ev) => {
      let finals = "";
      let interims = "";
      for (let i = 0; i < ev.results.length; i++) {
        const item = ev.results[i];
        const phrase = item[0]?.transcript ?? "";
        if (item.isFinal) {
          finals += `${phrase} `;
        } else {
          interims += `${phrase} `;
        }
      }
      // Alguns navegadores reiniciam ev.results após restart em onend
      const mergedFinal = finals.trim();
      const base = confirmedTranscriptRef.current;
      const combined = mergedFinal
        ? base && !mergedFinal.startsWith(base) && base.length > 0
          ? `${base} ${mergedFinal}`
          : mergedFinal
        : base;
      if (mergedFinal) {
        confirmedTranscriptRef.current = combined;
      }
      interimTranscriptRef.current = interims.trim();
      setLiveText(`${combined} ${interimTranscriptRef.current}`.trim());
    };

    rec.onerror = (ev) => {
      const code = ev?.error ?? "";
      if (code === "not-allowed") {
        cleanupAll();
        setRecording(false);
        toast.error("Permita o uso do microfone para gravar o resumo do pedido.");
        return;
      }
      const hasAnyText = Boolean(
        confirmedTranscriptRef.current.trim() || interimTranscriptRef.current.trim()
      );
      if (FATAL_SPEECH_ERRORS.has(code) && !hasAnyText && recordingRef.current) {
        // Troca automaticamente para gravação por MediaRecorder + Whisper
        try {
          rec.onend = null;
          rec.onerror = null;
          rec.stop();
        } catch {}
        speechRef.current = null;
        void startMediaFallbackRecording();
      }
    };

    rec.onend = () => {
      if (recordingRef.current && recordingModeRef.current === "speech") {
        try {
          const next = startSpeechInstance(SpeechCtor);
          speechRef.current = next;
          next.start();
        } catch {
          /* mantém texto já capturado */
        }
      }
    };

    return rec;
  }

  async function startLiveRecording() {
    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      await startMediaFallbackRecording();
      return;
    }

    try {
      confirmedTranscriptRef.current = "";
      interimTranscriptRef.current = "";
      setLiveText("");
      recordingModeRef.current = "speech";
      recordingRef.current = true;
      setRecording(true);
      startTimer();

      const rec = startSpeechInstance(SpeechCtor);
      speechRef.current = rec;
      rec.start();
    } catch {
      await startMediaFallbackRecording();
    }
  }

  async function stopLiveRecording() {
    if (recordingModeRef.current === "media") {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      } else {
        cleanupAll();
        setRecording(false);
      }
      return;
    }

    // Modo SpeechRecognition exclusivo: aguarda ~350ms pelo último onresult
    recordingRef.current = false;
    clearTimer();
    const rec = speechRef.current;
    if (rec) {
      rec.onend = null;
      try {
        rec.stop();
      } catch {}
    }
    setRecording(false);

    await new Promise((r) => setTimeout(r, 350));
    speechRef.current = null;
    recordingModeRef.current = null;

    const captured = `${confirmedTranscriptRef.current} ${interimTranscriptRef.current}`
      .replace(/\s+/g, " ")
      .trim();
    setLiveText("");

    if (!captured) {
      toast.error("Não ouvi nenhuma fala. Tente novamente falando mais perto do microfone.");
      return;
    }

    try {
      await organizeTranscriptOnServer(captured);
    } finally {
      setStatusLabel(null);
    }
  }

  const mm = Math.floor(elapsed / 60);
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="mt-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".ogg,.opus,.m4a,.mp3,.wav,.webm,.aac,audio/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {recording ? (
          <button
            type="button"
            onClick={() => void stopLiveRecording()}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/20"
          >
            <span className="size-2 animate-pulse rounded-full bg-rose-600" />
            <Square className="size-3 fill-rose-600" />
            {recordingModeRef.current === "speech"
              ? `Parar e organizar (${mm}:${ss})`
              : `Parar e transcrever (${mm}:${ss})`}
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "inline-flex min-h-10 items-center gap-1.5 rounded-full border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:bg-brand/5 disabled:opacity-50"
              )}
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin text-brand" />
              ) : (
                <Paperclip className="size-3.5 text-brand" />
              )}
              {statusLabel ?? "Subir áudio do WhatsApp"}
            </button>

            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => void startLiveRecording()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:bg-brand/5 disabled:opacity-50"
            >
              <Mic className="size-3.5 text-brand" />
              Gravar resumo falando
            </button>
          </>
        )}
      </div>

      {recording && recordingModeRef.current === "speech" && (
        <div className="rounded-lg border border-brand/20 bg-brand/5 px-3 py-2 text-xs leading-relaxed text-foreground">
          {liveText ? (
            <span>{liveText}</span>
          ) : (
            <span className="text-muted-foreground">Ouvindo você… pode falar naturalmente.</span>
          )}
        </div>
      )}
    </div>
  );
}
