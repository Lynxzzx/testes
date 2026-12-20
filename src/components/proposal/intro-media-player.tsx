"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, X } from "lucide-react";
import type { IntroMediaPayload } from "@/lib/public-proposal-loader";
import { cn } from "@/lib/utils";

const WAVE_BARS = [
  28, 45, 70, 52, 85, 60, 40, 92, 74, 58, 88, 65, 42, 78, 95, 62, 48, 72, 82, 54,
  36, 68, 90, 58, 44, 62, 34, 24,
];

function formatSec(total: number): string {
  const s = Math.max(0, Math.floor(total));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${mm}:${String(ss).padStart(2, "0")}`;
}

export function IntroMediaPlayer({
  media,
  demoAudioText,
  speakerName,
  avatarUrl,
  brandColor = "#4f46e5",
}: {
  media?: IntroMediaPayload | null;
  demoAudioText?: string;
  speakerName?: string;
  avatarUrl?: string;
  brandColor?: string;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const demoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [playing, setPlaying] = useState(false);
  const [videoExpanded, setVideoExpanded] = useState(false);
  const [speed, setSpeed] = useState<1 | 1.5>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    media?.durationSec && media.durationSec > 0
      ? media.durationSec
      : demoAudioText
        ? 16
        : 0
  );

  const isDemoVoice = !media && Boolean(demoAudioText);

  useEffect(() => {
    return () => {
      if (demoTimerRef.current) clearInterval(demoTimerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!media && !demoAudioText) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const initialLetter = (speakerName || "P").trim().slice(0, 1).toUpperCase();

  function stopDemoSpeech() {
    if (demoTimerRef.current) {
      clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setPlaying(false);
  }

  function toggleDemoPlay() {
    if (playing) {
      stopDemoSpeech();
      return;
    }
    setCurrentTime(0);
    setPlaying(true);

    const estDuration = 16;
    setDuration(estDuration);
    const start = Date.now();

    if (typeof window !== "undefined" && "speechSynthesis" in window && demoAudioText) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(demoAudioText);
        utter.lang = "pt-BR";
        utter.rate = speed === 1.5 ? 1.25 : 1.02;
        const voices = window.speechSynthesis.getVoices();
        const ptVoice = voices.find((v) => v.lang.toLowerCase().startsWith("pt"));
        if (ptVoice) utter.voice = ptVoice;
        utter.onend = () => {
          setCurrentTime(estDuration);
          stopDemoSpeech();
        };
        utter.onerror = () => {
          // Mantém animação cronometrada mesmo se navegador bloquear voz
        };
        window.speechSynthesis.speak(utter);
      } catch {
        /* fallback visual silencioso */
      }
    }

    demoTimerRef.current = setInterval(() => {
      const elapsed = ((Date.now() - start) / 1000) * speed;
      if (elapsed >= estDuration) {
        setCurrentTime(estDuration);
        stopDemoSpeech();
      } else {
        setCurrentTime(elapsed);
      }
    }, 150);
  }

  function toggleAudioPlay() {
    if (isDemoVoice) {
      toggleDemoPlay();
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.playbackRate = speed;
      void el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  function toggleSpeed() {
    const next: 1 | 1.5 = speed === 1 ? 1.5 : 1;
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  function openVideoBubble() {
    setVideoExpanded(true);
    setTimeout(() => {
      if (videoRef.current) {
        void videoRef.current.play().catch(() => {});
        setPlaying(true);
      }
    }, 80);
  }

  function closeVideoBubble() {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    setPlaying(false);
    setVideoExpanded(false);
  }

  if (media?.type === "video") {
    return (
      <div className="mb-5">
        {!videoExpanded ? (
          <button
            type="button"
            onClick={openVideoBubble}
            className="group flex w-full items-center gap-4 rounded-2xl border bg-white p-3.5 text-left shadow-xs transition-all hover:border-slate-300 hover:shadow-sm sm:w-auto sm:pr-6"
          >
            <div
              className="relative size-16 shrink-0 overflow-hidden rounded-full ring-2 ring-offset-2 sm:size-[72px]"
              style={{ ["--tw-ring-color" as string]: brandColor }}
            >
              <video
                src={media.dataUrl}
                muted
                playsInline
                preload="metadata"
                className="size-full object-cover"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-slate-950/35 text-white transition-transform group-hover:scale-105">
                <Play className="ml-0.5 size-6 fill-white" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white"
                style={{ backgroundColor: brandColor }}
              >
                Recado rápido · {formatSec(media.durationSec || duration)}
              </span>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {media.caption ||
                  `Oi! ${speakerName ? `${speakerName} gravou` : "Gravei"} um vídeo curto explicando esta proposta`}
              </p>
              <p className="text-xs text-slate-500">Toque para assistir (em poucos segundos)</p>
            </div>
          </button>
        ) : (
          <div className="animate-pop-in relative overflow-hidden rounded-2xl border bg-slate-950 p-3 shadow-lg sm:inline-block sm:w-[320px]">
            <button
              type="button"
              onClick={closeVideoBubble}
              aria-label="Fechar vídeo"
              className="absolute right-4 top-4 z-10 flex size-8 items-center justify-center rounded-full bg-slate-950/70 text-white backdrop-blur hover:bg-slate-900"
            >
              <X className="size-4" />
            </button>
            <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-2xl bg-slate-900">
              <video
                ref={videoRef}
                src={media.dataUrl}
                playsInline
                controls
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                className="size-full object-cover"
              />
            </div>
            {media.caption && (
              <p className="mt-2.5 px-1 text-center text-xs text-slate-200">{media.caption}</p>
            )}
          </div>
        )}
      </div>
    );
  }

  // Modo Áudio (real ou demonstração)
  return (
    <div className="mb-5 rounded-2xl border bg-white p-3.5 shadow-xs sm:p-4">
      {!isDemoVoice && media?.dataUrl && (
        <audio
          ref={audioRef}
          src={media.dataUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false);
            setCurrentTime(0);
          }}
        />
      )}

      <div className="flex items-center gap-3 sm:gap-4">
        {/* Avatar */}
        <div className="relative shrink-0">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={speakerName || "Apresentador"}
              className="size-12 rounded-full border object-cover sm:size-13"
            />
          ) : (
            <span
              className="flex size-12 items-center justify-center rounded-full text-base font-bold text-white sm:size-13"
              style={{ backgroundColor: brandColor }}
            >
              {initialLetter}
            </span>
          )}
          <span
            className={cn(
              "absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full border-2 border-white text-white",
              playing && "animate-pulse"
            )}
            style={{ backgroundColor: brandColor }}
          >
            <Volume2 className="size-2.5" />
          </span>
        </div>

        {/* Botão Play / Pause */}
        <button
          type="button"
          onClick={toggleAudioPlay}
          style={{ backgroundColor: brandColor }}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-white shadow-xs transition-transform active:scale-95"
          aria-label={playing ? "Pausar recado" : "Ouvir recado"}
        >
          {playing ? (
            <Pause className="size-5 fill-white" />
          ) : (
            <Play className="ml-0.5 size-5 fill-white" />
          )}
        </button>

        {/* Onda sonora e metadados */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-semibold text-slate-900 sm:text-sm">
              {media?.caption ||
                `Recado rápido de ${speakerName || "quem preparou sua proposta"}`}
            </p>
            <button
              type="button"
              onClick={toggleSpeed}
              className="shrink-0 rounded-full border bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100"
            >
              {speed}x
            </button>
          </div>

          <div
            className="mt-2 flex h-7 items-center gap-[3px]"
            aria-hidden="true"
          >
            {WAVE_BARS.map((heightPct, idx) => {
              const barPct = ((idx + 1) / WAVE_BARS.length) * 100;
              const filled = barPct <= progressPct;
              return (
                <span
                  key={idx}
                  className="flex-1 rounded-full transition-colors duration-150"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: filled ? brandColor : "#cbd5e1",
                  }}
                />
              );
            })}
          </div>

          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
            <span>
              {playing
                ? formatSec(currentTime)
                : isDemoVoice
                  ? "Clique em Play para ouvir o recado de demonstração"
                  : "Ouça antes de ler os valores"}
            </span>
            <span className="font-mono">{formatSec(duration)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
