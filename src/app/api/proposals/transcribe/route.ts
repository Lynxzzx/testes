import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { streamChatWithFallback } from "@/lib/ai/openrouter";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB

function guessAudioFormat(fileName: string, mimeType: string): string {
  const lower = `${fileName} ${mimeType}`.toLowerCase();
  if (lower.includes("ogg") || lower.includes("opus")) return "ogg";
  if (lower.includes("m4a") || lower.includes("mp4")) return "m4a";
  if (lower.includes("wav")) return "wav";
  if (lower.includes("webm")) return "webm";
  if (lower.includes("aac")) return "aac";
  if (lower.includes("flac")) return "flac";
  return "mp3";
}

function parseStructuredJson(raw: string): {
  transcript?: string;
  structuredBrief?: string;
  clientName?: string;
} {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return { structuredBrief: cleaned };
  try {
    const obj = JSON.parse(match[0]) as {
      transcript?: string;
      structuredBrief?: string;
      clientName?: string;
    };
    return {
      transcript: typeof obj.transcript === "string" ? obj.transcript.trim() : undefined,
      structuredBrief:
        typeof obj.structuredBrief === "string" ? obj.structuredBrief.trim() : undefined,
      clientName: typeof obj.clientName === "string" ? obj.clientName.trim() : undefined,
    };
  } catch {
    return { structuredBrief: cleaned };
  }
}

async function transcribeViaWhisper(
  url: string,
  apiKey: string,
  model: string,
  file: File
): Promise<string> {
  const form = new FormData();
  form.append("file", file, file.name || "audio.ogg");
  form.append("model", model);
  form.append("language", "pt");
  form.append("response_format", "json");

  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Whisper ${model} erro ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as { text?: string };
  return (data.text ?? "").trim();
}

async function structureTranscriptWithAI(transcript: string): Promise<{
  structuredBrief: string;
  clientName: string;
}> {
  try {
    const { stream } = await streamChatWithFallback([
      {
        role: "system",
        content: `Você transforma transcrições bagunçadas de áudios do WhatsApp em um briefing limpo e objetivo em português do Brasil.
Retorne APENAS um JSON válido com:
{"structuredBrief": "...", "clientName": "..."}
Regras:
- Preserve TODOS os detalhes reais ditos no áudio: o que o cliente quer, quantidade, prazo, orçamento (se mencionado), urgência e restrições.
- Remova enrolação, pausas, repetições e "tipo assim / né / é...".
- Se o nome do cliente/empresa for mencionado, coloque em "clientName", senão "".`,
      },
      {
        role: "user",
        content: `Transcrição do áudio:\n"""\n${transcript}\n"""`,
      },
    ]);

    let raw = "";
    for await (const chunk of stream) raw += chunk;
    const parsed = parseStructuredJson(raw);
    return {
      structuredBrief: parsed.structuredBrief || transcript,
      clientName: parsed.clientName || "",
    };
  } catch {
    return { structuredBrief: transcript, clientName: "" };
  }
}

async function transcribeViaOpenRouterAudio(
  file: File,
  apiKey: string
): Promise<{ transcript: string; structuredBrief: string; clientName: string }> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");
  const format = guessAudioFormat(file.name, file.type);

  const models = [
    process.env.OPENROUTER_AUDIO_MODEL,
    "google/gemini-2.5-flash",
    "google/gemini-2.0-flash-001",
    "openai/gpt-4o-mini-audio-preview",
  ].filter(Boolean) as string[];

  let lastErr = "";
  for (const model of models) {
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://usepropoz.com.br",
          "X-Title": "Propoz",
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Ouça este áudio em português do Brasil (pode ser um áudio encaminhado do WhatsApp de um cliente ou um resumo gravado por um freelancer).
1. Transcreva fielmente o conteúdo.
2. Organize um briefing direto e claro preservando escopo, prazo, orçamento e nome do cliente (se houver).
Responda SOMENTE em JSON válido:
{"transcript": "...", "structuredBrief": "...", "clientName": "..."}`,
                },
                {
                  type: "input_audio",
                  input_audio: {
                    data: base64,
                    format,
                  },
                },
              ],
            },
          ],
        }),
      });

      if (!res.ok) {
        lastErr = await res.text().catch(() => `HTTP ${res.status}`);
        continue;
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const raw = data.choices?.[0]?.message?.content?.trim() ?? "";
      if (!raw) continue;

      const parsed = parseStructuredJson(raw);
      const transcript = parsed.transcript || parsed.structuredBrief || raw;
      const structuredBrief = parsed.structuredBrief || transcript;
      if (transcript.length >= 5) {
        return {
          transcript,
          structuredBrief,
          clientName: parsed.clientName || "",
        };
      }
    } catch (err) {
      lastErr = (err as Error)?.message ?? "erro de rede";
    }
  }

  throw new Error(lastErr || "Nenhum modelo de áudio disponível no momento.");
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const formData = await req.formData().catch(() => null);
  const audio = formData?.get("audio");
  if (!audio || !(audio instanceof File)) {
    return NextResponse.json(
      { error: "Envie um arquivo de áudio válido." },
      { status: 400 }
    );
  }

  if (audio.size === 0 || audio.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "O áudio deve ter no máximo 15 MB." },
      { status: 400 }
    );
  }

  try {
    // 1) Groq Whisper (ultra rápido se configurado)
    if (process.env.GROQ_API_KEY) {
      const transcript = await transcribeViaWhisper(
        "https://api.groq.com/openai/v1/audio/transcriptions",
        process.env.GROQ_API_KEY,
        "whisper-large-v3-turbo",
        audio
      );
      if (transcript) {
        const structured = await structureTranscriptWithAI(transcript);
        return NextResponse.json({ transcript, ...structured });
      }
    }

    // 2) OpenAI Whisper (se configurado)
    if (process.env.OPENAI_API_KEY) {
      const transcript = await transcribeViaWhisper(
        "https://api.openai.com/v1/audio/transcriptions",
        process.env.OPENAI_API_KEY,
        "whisper-1",
        audio
      );
      if (transcript) {
        const structured = await structureTranscriptWithAI(transcript);
        return NextResponse.json({ transcript, ...structured });
      }
    }

    // 3) OpenRouter multimodal input_audio (usa OPENROUTER_API_KEY já existente)
    if (process.env.OPENROUTER_API_KEY) {
      const result = await transcribeViaOpenRouterAudio(audio, process.env.OPENROUTER_API_KEY);
      return NextResponse.json(result);
    }

    return NextResponse.json(
      {
        error:
          "Serviço de transcrição de arquivo indisponível agora. Use o botão \"Gravar resumo falando\" (ditado ao vivo) ou cole o texto.",
      },
      { status: 503 }
    );
  } catch (err) {
    console.error("[transcribe]", err);
    return NextResponse.json(
      {
        error:
          "Não foi possível transcrever esse arquivo de áudio agora. Tente gravar pelo microfone ao vivo ou cole o texto.",
      },
      { status: 503 }
    );
  }
}
