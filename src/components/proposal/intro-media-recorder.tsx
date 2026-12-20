"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Loader2,
  Mic,
  Paperclip,
  Square,
  Trash2,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { IntroMediaPayload } from "@/lib/public-proposal-loader";
import { cn } from "@/lib/utils";

const MAX_DURATION_SEC = 30;
const MAX_FILE_BYTES = 2_500_000;

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.readAsDataURL(file);
  });
}

export function IntroMediaRecorder({
  proposalId,
  clientName,
  initialMedia,
  onSaved,
}: {
  proposalId: string;
  clientName?: string;
  initialMedia?: IntroMediaPayload | null;
  onSaved?: (media: IntroMediaPayload | null) => void;
}) {
  const [savedMedia, setSavedMedia] = useState<IntroMediaPayload | null>(initialMedia ?? null);
  const [draftMedia, setDraftMedia] = useState<IntroMediaPayload | null>(null);
  const [caption, setCaption] = useState(initialMedia?.caption ?? "");
  const [recordingMode, setRecordingMode] = useState<"audio" | "video" | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [saving, setSaving] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function stopTracks() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = null;
    }
  }

  useEffect(() => {
    return () => {
      try {
        mediaRecorderRef.current?.stop();
      } catch {}
      stopTracks();
    };
  }, []);

  async function startRecording(mode: "audio" | "video") {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return toast.error("Seu navegador não liberou acesso ao microfone/câmera.");
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia(
        mode === "video"
          ? { audio: true, video: { width: { ideal: 360 }, height: { ideal: 360 }, facingMode: "user" } }
          : { audio: true }
      );
      streamRef.current = stream;

      if (mode === "video" && videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        void videoPreviewRef.current.play().catch(() => {});
      }

      const preferredTypes =
        mode === "video"
          ? ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]
          : ["audio/webm;codecs=opus", "audio/webm", "audio/ogg", "audio/mp4"];
      const supportedType = preferredTypes.find(
        (t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)
      );

      const recorder = new MediaRecorder(stream, {
        ...(supportedType ? { mimeType: supportedType } : {}),
        ...(mode === "video"
          ? { videoBitsPerSecond: 220_000, audioBitsPerSecond: 24_000 }
          : { audioBitsPerSecond: 32_000 }),
      });

      chunksRef.current = [];
      const startedAt = Date.now();
      setElapsed(0);
      setRecordingMode(mode);
      setDraftMedia(null);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const finalDuration = Math.min(
          MAX_DURATION_SEC,
          Math.max(1, Math.round((Date.now() - startedAt) / 1000))
        );
        const mime =
          recorder.mimeType || (mode === "video" ? "video/webm" : "audio/webm");
        const blob = new Blob(chunksRef.current, { type: mime });
        stopTracks();
        setRecordingMode(null);

        if (blob.size > MAX_FILE_BYTES) {
          toast.error("Gravação ficou acima de 2,5 MB. Tente gravar um recado um pouco mais curto.");
          return;
        }
        try {
          const dataUrl = await readFileAsDataUrl(blob);
          setDraftMedia({
            type: mode,
            dataUrl,
            durationSec: finalDuration,
            caption: caption.trim(),
          });
        } catch (err) {
          toast.error((err as Error).message);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();

      timerRef.current = setInterval(() => {
        const sec = Math.floor((Date.now() - startedAt) / 1000);
        setElapsed(sec);
        if (sec >= MAX_DURATION_SEC) {
          stopRecording();
        }
      }, 250);
    } catch {
      stopTracks();
      setRecordingMode(null);
      toast.error(
        mode === "video"
          ? "Permita acesso à câmera e ao microfone para gravar sua bolinha de vídeo."
          : "Permita acesso ao microfone para gravar seu recado de áudio."
      );
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    } else {
      stopTracks();
      setRecordingMode(null);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const isVideo = file.type.startsWith("video/");
    const isAudio = file.type.startsWith("audio/");
    if (!isVideo && !isAudio) {
      return toast.error("Escolha um arquivo de áudio ou vídeo curto.");
    }
    if (file.size > MAX_FILE_BYTES) {
      return toast.error("Arquivo muito grande (máx. 2,5 MB para abrir rápido no celular do cliente).");
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setDraftMedia({
        type: isVideo ? "video" : "audio",
        dataUrl,
        durationSec: 20,
        caption: caption.trim(),
      });
      toast.success("Arquivo carregado! Agora clique em Salvar na proposta.");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  async function handleSave() {
    const target = draftMedia ?? savedMedia;
    if (!target) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/proposals/${proposalId}/intro-media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: target.type,
          dataUrl: target.dataUrl,
          durationSec: target.durationSec,
          caption: caption.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Erro ao salvar recado.");
      setSavedMedia(data.introMedia);
      setDraftMedia(null);
      onSaved?.(data.introMedia);
      toast.success("Recado salvo! Ele já aparece no topo do link do cliente.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    setSaving(true);
    try {
      const res = await fetch(`/api/proposals/${proposalId}/intro-media`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Erro ao remover recado.");
      setSavedMedia(null);
      setDraftMedia(null);
      setCaption("");
      onSaved?.(null);
      toast.success("Recado removido da proposta.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const activePreview = draftMedia ?? savedMedia;
  const greetingName = clientName?.trim() || "cliente";

  return (
    <div className="rounded-xl border bg-background p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Recado pessoal no topo (15–30s)</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Um áudio ou bolinha de vídeo curta quebra a frieza de mandar só preço.
          </p>
        </div>
        {savedMedia && !draftMedia && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            <Check className="size-3" /> Ativo
          </span>
        )}
      </div>

      {/* Estado gravando */}
      {recordingMode && (
        <div className="mt-3 space-y-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
          {recordingMode === "video" && (
            <div className="mx-auto size-40 overflow-hidden rounded-full border-4 border-rose-500/70 bg-slate-900 shadow-md">
              <video
                ref={videoPreviewRef}
                muted
                playsInline
                className="size-full scale-x-[-1] object-cover"
              />
            </div>
          )}
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700">
              <span className="size-2 animate-pulse rounded-full bg-rose-600" />
              Gravando {recordingMode === "video" ? "vídeo" : "áudio"}…
            </span>
            <span className="font-mono font-semibold text-rose-700">
              {elapsed}s / {MAX_DURATION_SEC}s
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-rose-200">
            <div
              className="h-full bg-rose-600 transition-all duration-200"
              style={{ width: `${Math.min(100, (elapsed / MAX_DURATION_SEC) * 100)}%` }}
            />
          </div>
          <p className="text-[11px] italic text-muted-foreground">
            Dica: &ldquo;Oi {greetingName}, montei essa proposta pensando no que conversamos...&rdquo;
          </p>
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={stopRecording}
            className="w-full"
          >
            <Square className="size-3.5 fill-white" /> Parar gravação
          </Button>
        </div>
      )}

      {/* Preview da gravação/mídia salva */}
      {!recordingMode && activePreview && (
        <div className="mt-3 space-y-2.5 rounded-xl border bg-muted/20 p-3">
          {activePreview.type === "video" ? (
            <div className="mx-auto size-36 overflow-hidden rounded-full border-2 border-brand/40 bg-slate-900">
              <video
                src={activePreview.dataUrl}
                controls
                playsInline
                className="size-full object-cover"
              />
            </div>
          ) : (
            <audio src={activePreview.dataUrl} controls className="h-9 w-full" />
          )}

          <Input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={`Legenda curta (ex.: Oi ${greetingName}, fiz um resumo rápido)`}
            maxLength={140}
            className="h-9 bg-background text-xs"
          />

          <div className="flex flex-wrap gap-2">
            {(draftMedia || caption.trim() !== (savedMedia?.caption ?? "")) && (
              <Button
                type="button"
                variant="brand"
                size="sm"
                onClick={handleSave}
                disabled={saving}
                className="flex-1"
              >
                {saving ? <Loader2 className="animate-spin" /> : <Check />}
                Salvar na proposta
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRemove}
              disabled={saving}
              className={cn(
                "text-destructive hover:bg-destructive/10 hover:text-destructive",
                !draftMedia && caption.trim() === (savedMedia?.caption ?? "") && "flex-1"
              )}
            >
              <Trash2 className="size-3.5" />
              Remover
            </Button>
          </div>
        </div>
      )}

      {/* Botões de ação para gravar ou subir arquivo */}
      {!recordingMode && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => startRecording("audio")}
            disabled={saving}
            className="min-h-10 text-xs"
          >
            <Mic className="size-3.5 text-brand" />
            {activePreview ? "Regravar áudio" : "Gravar áudio"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => startRecording("video")}
            disabled={saving}
            className="min-h-10 text-xs"
          >
            <Video className="size-3.5 text-brand" />
            {activePreview ? "Regravar vídeo" : "Bolinha vídeo"}
          </Button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={saving}
            className="col-span-2 inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-brand/40 hover:text-foreground"
          >
            <Paperclip className="size-3" /> Ou subir áudio/vídeo curto (até 2,5 MB)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,video/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      )}
    </div>
  );
}
