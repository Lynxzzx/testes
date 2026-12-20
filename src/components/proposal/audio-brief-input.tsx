"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Paperclip, Square } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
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
  const liveTranscriptRef = useRef("");
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [transcribing, setTranscribing] = useState(false);

  function cleanupRecording() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      speechRef.current?.stop();
    } catch {}
    speechRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  useEffect(() => {
    return () => {
      try {
        recorderRef.current?.stop();
      } catch {}
      cleanupRecording();
    };
  }, []);

  async function sendAudioToServer(blob: Blob, fileName: string, liveFallback = "") {
    setTranscribing(true);
    try {
      const form = new FormData();
      form.append("audio", blob, fileName);

      const res = await fetch("/api/proposals/transcribe", {
        method: "POST",
        body: form,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (liveFallback.trim().length >= 10) {
          onBriefReady({ brief: liveFallback.trim() });
          toast.success("Resumo preenchido com o ditado ao vivo!");
          return;
        }
        throw new Error(data.error ?? "Não foi possível transcrever o áudio.");
      }

      const finalText = (data.structuredBrief || data.transcript || liveFallback).trim();
      if (!finalText) {
        throw new Error("Não consegui entender fala neste áudio.");
      }

      onBriefReady({
        brief: finalText,
        clientName: data.clientName || undefined,
      });
      toast.success("Áudio transcrito e organizado! Revise e gere sua proposta.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setTranscribing(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      return toast.error("O áudio deve ter no máximo 15 MB.");
    }
    await sendAudioToServer(file, file.name || "whatsapp-audio.ogg");
  }

  async function startLiveRecording() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return toast.error("Seu navegador não liberou o microfone.");
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      liveTranscriptRef.current = "";
      const SpeechCtor = getSpeechRecognitionCtor();
      if (SpeechCtor) {
        try {
          const rec = new SpeechCtor();
          rec.lang = "pt-BR";
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (ev) => {
            let full = "";
            for (let i = 0; i < ev.results.length; i++) {
              full += `${ev.results[i][0].transcript} `;
            }
            liveTranscriptRef.current = full.trim();
          };
          rec.onerror = () => {};
          rec.start();
          speechRef.current = rec;
        } catch {
          speechRef.current = null;
        }
      }

      const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg", "audio/mp4"];
      const mimeType = preferred.find(
        (t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)
      );
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

      chunksRef.current = [];
      const startedAt = Date.now();
      setElapsed(0);
      setRecording(true);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const liveFallback = liveTranscriptRef.current;
        const mime = recorder.mimeType || "audio/webm";
        const ext = mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "m4a" : "webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        cleanupRecording();
        setRecording(false);
        await sendAudioToServer(blob, `resumo.${ext}`, liveFallback);
      };

      recorderRef.current = recorder;
      recorder.start();

      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startedAt) / 1000));
      }, 300);
    } catch {
      cleanupRecording();
      setRecording(false);
      toast.error("Permita o uso do microfone para gravar o resumo do pedido.");
    }
  }

  function stopLiveRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else {
      cleanupRecording();
      setRecording(false);
    }
  }

  const mm = Math.floor(elapsed / 60);
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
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
          onClick={stopLiveRecording}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/20"
        >
          <span className="size-2 animate-pulse rounded-full bg-rose-600" />
          <Square className="size-3 fill-rose-600" />
          Parar e transcrever ({mm}:{ss})
        </button>
      ) : (
        <>
          <button
            type="button"
            disabled={disabled || transcribing}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "inline-flex min-h-10 items-center gap-1.5 rounded-full border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:bg-brand/5 disabled:opacity-50"
            )}
          >
            {transcribing ? (
              <Loader2 className="size-3.5 animate-spin text-brand" />
            ) : (
              <Paperclip className="size-3.5 text-brand" />
            )}
            {transcribing ? "Transcrevendo áudio…" : "Subir áudio do WhatsApp"}
          </button>

          <button
            type="button"
            disabled={disabled || transcribing}
            onClick={startLiveRecording}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:bg-brand/5 disabled:opacity-50"
          >
            <Mic className="size-3.5 text-brand" />
            Gravar resumo falando
          </button>
        </>
      )}
    </div>
  );
}
