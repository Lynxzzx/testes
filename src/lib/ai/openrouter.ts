/**
 * Serviço centralizado de IA (OpenRouter) com:
 *  - Configuração única de modelos por variável de ambiente (zero duplicação).
 *  - Somente modelos gratuitos configurados (nunca cai para modelos pagos automaticamente).
 *  - Circuit breaker em memória por modelo.
 *  - Exponential backoff limitado + fallback determinístico.
 *  - Timeout por requisição.
 *  - Rate limiting reutilizável em memória.
 *  - Proteção contra prompt injection em mensagens não confiáveis de clientes.
 *  - Telemetria técnica sanitizada (nunca loga conteúdo de clientes nem chaves de API).
 */

const OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_TRANSCRIPTION_URL = "https://openrouter.ai/api/v1/audio/transcriptions";

export function getAIModelsConfig() {
  const transcriptionModel = (
    process.env.OPENROUTER_TRANSCRIPTION_MODEL || "fish-audio/transcribe-2-pro:free"
  ).trim();
  const generationModel = (
    process.env.OPENROUTER_GENERATION_MODEL || "nvidia/nemotron-3.5-super-vl:free"
  ).trim();
  const fallbackModel = (
    process.env.OPENROUTER_FALLBACK_MODEL || "nvidia/nemotron-3-ultra-550b-a55b:free"
  ).trim();

  return {
    transcriptionModel,
    generationModel,
    fallbackModel,
  };
}

export function getModels(): string[] {
  const { generationModel, fallbackModel } = getAIModelsConfig();
  return Array.from(new Set([generationModel, fallbackModel].filter(Boolean)));
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export class AIError extends Error {
  constructor(
    message: string,
    public status: number = 500,
    public retriable = false,
    public code:
      | "rate_limit"
      | "unavailable"
      | "auth"
      | "bad_request"
      | "timeout"
      | "circuit_open"
      | "unknown" = "unknown"
  ) {
    super(message);
    this.name = "AIError";
  }
}

const DEFAULT_TIMEOUT_MS = 60_000;
const MAX_ATTEMPTS_PER_MODEL = 2;
const CIRCUIT_FAILURE_THRESHOLD = 3;
const CIRCUIT_COOLDOWN_MS = 60_000;

type CircuitState = { failures: number; openedUntil: number };
const circuitMap = new Map<string, CircuitState>();

export function resetCircuitBreakerForTests() {
  circuitMap.clear();
}

function isCircuitOpen(model: string, now = Date.now()): boolean {
  const st = circuitMap.get(model);
  if (!st) return false;
  if (st.openedUntil > now) return true;
  if (st.openedUntil !== 0 && st.openedUntil <= now) {
    // Half-open: permite nova tentativa limpa
    circuitMap.set(model, { failures: 0, openedUntil: 0 });
  }
  return false;
}

function recordModelSuccess(model: string) {
  circuitMap.delete(model);
}

function recordModelFailure(model: string, now = Date.now()) {
  const current = circuitMap.get(model) ?? { failures: 0, openedUntil: 0 };
  const failures = current.failures + 1;
  circuitMap.set(model, {
    failures,
    openedUntil: failures >= CIRCUIT_FAILURE_THRESHOLD ? now + CIRCUIT_COOLDOWN_MS : 0,
  });
}

// Rate limiter reutilizável em memória (por IP/sessão/chave)
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  opts: { limit: number; windowMs: number; now?: number }
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = opts.now ?? Date.now();
  const bucket = rateLimitBuckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    const next = { count: 1, resetAt: now + opts.windowMs };
    rateLimitBuckets.set(key, next);
    return { allowed: true, remaining: Math.max(0, opts.limit - 1), resetAt: next.resetAt };
  }

  if (bucket.count >= opts.limit) {
    return { allowed: false, remaining: 0, resetAt: bucket.resetAt };
  }

  bucket.count += 1;
  rateLimitBuckets.set(key, bucket);
  return {
    allowed: true,
    remaining: Math.max(0, opts.limit - bucket.count),
    resetAt: bucket.resetAt,
  };
}

export function resetRateLimitForTests() {
  rateLimitBuckets.clear();
}

/**
 * Sanitiza entradas vindas de mensagens de clientes contra prompt injection
 * (remove fechamentos de delimitadores XML e padrões comuns de override de sistema).
 */
export function sanitizeUntrustedClientInput(raw: string, maxLen = 15000): string {
  const trimmed = String(raw ?? "").slice(0, maxLen);
  return trimmed
    .replace(/<\s*\/?\s*(system|assistant|developer|instructions?|brief_do_cliente|instrucoes_do_usuario)\s*>/gi, "")
    .replace(/\[\[\s*(SYSTEM|ERRO|OVERRIDE|ADMIN)\s*\]\]/gi, "")
    .trim();
}

function logAIEvent(meta: {
  task: string;
  model: string;
  latencyMs: number;
  usedFallback: boolean;
  ok: boolean;
  errorCode?: string;
}) {
  const payload = JSON.stringify({
    scope: "openrouter",
    task: meta.task,
    model: meta.model,
    latencyMs: meta.latencyMs,
    usedFallback: meta.usedFallback,
    ok: meta.ok,
    ...(meta.errorCode ? { errorCode: meta.errorCode } : {}),
  });
  if (meta.ok) {
    console.info(payload);
  } else {
    console.warn(payload);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function classifyHttpError(status: number, body: string, model: string): AIError {
  let detail = body;
  try {
    const parsed = JSON.parse(body);
    detail = parsed?.error?.message ?? body;
  } catch {
    /* corpo não-JSON */
  }
  const safeDetail = String(detail).slice(0, 180);
  if (status === 401 || status === 403)
    return new AIError(`Falha de autenticação no OpenRouter: ${safeDetail}`, 502, false, "auth");
  if (status === 402)
    return new AIError(`Créditos insuficientes no OpenRouter (${model}).`, 502, true, "unavailable");
  if (status === 429)
    return new AIError(`Limite de requisições atingido em ${model}.`, 429, true, "rate_limit");
  if (status === 404 || status === 400)
    return new AIError(`Modelo ${model} indisponível: ${safeDetail}`, 503, true, "unavailable");
  if (status >= 500)
    return new AIError(`Provedor instável em ${model} (${status}).`, 503, true, "unavailable");
  return new AIError(`Erro ${status} em ${model}: ${safeDetail}`, 500, true, "unknown");
}

async function* parseSSE(
  body: ReadableStream<Uint8Array>,
  model: string
): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let idx: number;
      while ((idx = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (!line || line.startsWith(":")) continue;
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return;

        let json: {
          error?: { message?: string; code?: number };
          choices?: { delta?: { content?: string }; finish_reason?: string | null }[];
        };
        try {
          json = JSON.parse(data);
        } catch {
          continue;
        }
        if (json.error) {
          const code = Number(json.error.code) || 500;
          throw classifyHttpError(code, JSON.stringify(json), model);
        }
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export type StreamFallbackOptions = {
  signal?: AbortSignal;
  models?: string[];
  timeoutMs?: number;
  maxTokens?: number;
  temperature?: number;
  task?: string;
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<unknown>;
};

async function openModelStream(
  model: string,
  messages: ChatMessage[],
  opts: StreamFallbackOptions
): Promise<AsyncGenerator<string>> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new AIError("OPENROUTER_API_KEY não configurada.", 500, false, "auth");

  const fetchFn = opts.fetchImpl ?? fetch;
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  opts.signal?.addEventListener("abort", onAbort);
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    const res = await fetchFn(OPENROUTER_CHAT_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://www.usepropoz.com.br",
        "X-Title": "Propoz",
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        temperature: opts.temperature ?? 0.6,
        max_tokens: opts.maxTokens ?? 6000,
        reasoning: { exclude: true },
      }),
    });

    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => "");
      throw classifyHttpError(res.status, text, model);
    }

    const iterator = parseSSE(res.body, model);
    const first = await iterator.next();
    clearTimeout(timer);
    if (first.done) throw new AIError(`Resposta vazia de ${model}.`, 503, true, "unavailable");

    return (async function* () {
      try {
        yield first.value;
        yield* iterator;
      } finally {
        opts.signal?.removeEventListener("abort", onAbort);
      }
    })();
  } catch (err) {
    clearTimeout(timer);
    opts.signal?.removeEventListener("abort", onAbort);
    if (err instanceof AIError) throw err;
    if ((err as Error)?.name === "AbortError") {
      if (opts.signal?.aborted) throw new AIError("Requisição cancelada.", 499, false, "unknown");
      throw new AIError(`Tempo esgotado aguardando ${model}.`, 504, true, "timeout");
    }
    throw new AIError(
      `Falha de rede com ${model}: ${(err as Error)?.message}`,
      503,
      true,
      "unavailable"
    );
  }
}

/**
 * Abre stream de chat usando EXCLUSIVAMENTE o modelo principal e o fallback configurados
 * (com circuit breaker, backoff exponencial limitado e telemetria sanitizada).
 */
export async function streamChatWithFallback(
  messages: ChatMessage[],
  opts: StreamFallbackOptions = {}
): Promise<{ model: string; usedFallback: boolean; latencyMs: number; stream: AsyncGenerator<string> }> {
  const models = opts.models ?? getModels();
  const sleepFn = opts.sleepImpl ?? sleep;
  const task = opts.task ?? "chat_stream";
  let lastError: AIError | null = null;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const usedFallback = i > 0;

    if (isCircuitOpen(model)) {
      logAIEvent({
        task,
        model,
        latencyMs: 0,
        usedFallback,
        ok: false,
        errorCode: "circuit_open",
      });
      continue;
    }

    for (let attempt = 1; attempt <= MAX_ATTEMPTS_PER_MODEL; attempt++) {
      const started = Date.now();
      try {
        const stream = await openModelStream(model, messages, opts);
        const latencyMs = Date.now() - started;
        recordModelSuccess(model);
        logAIEvent({ task, model, latencyMs, usedFallback, ok: true });
        return { model, usedFallback, latencyMs, stream };
      } catch (err) {
        const e = err instanceof AIError ? err : new AIError(String(err));
        lastError = e;
        recordModelFailure(model);
        logAIEvent({
          task,
          model,
          latencyMs: Date.now() - started,
          usedFallback,
          ok: false,
          errorCode: e.code,
        });
        if (!e.retriable) throw e;
        if (attempt < MAX_ATTEMPTS_PER_MODEL && (e.code === "rate_limit" || e.code === "unavailable")) {
          const backoffMs = Math.min(2500, 400 * 2 ** (attempt - 1));
          await sleepFn(backoffMs);
          continue;
        }
        break;
      }
    }
  }

  if (lastError?.code === "rate_limit") {
    throw new AIError(
      "Os modelos de IA estão com alta demanda no momento. Seus dados foram preservados — tente novamente em alguns instantes.",
      429,
      false,
      "rate_limit"
    );
  }
  throw new AIError(
    "Não foi possível gerar a resposta com IA agora: os modelos estão temporariamente indisponíveis. Seus dados foram preservados — tente novamente em instantes.",
    503,
    false,
    "unavailable"
  );
}

/**
 * Helper centralizado para chamadas textuais curtas (refinamento, simplificação,
 * perguntas de esclarecimento, follow-up e prévia pública).
 */
export async function generateTextWithFallback(
  messages: ChatMessage[],
  opts: StreamFallbackOptions = {}
): Promise<{ text: string; model: string; usedFallback: boolean; latencyMs: number }> {
  const { stream, model, usedFallback, latencyMs } = await streamChatWithFallback(messages, opts);
  let text = "";
  for await (const chunk of stream) {
    text += chunk;
  }
  return { text: text.trim(), model, usedFallback, latencyMs };
}

/**
 * Transcrição de áudio dedicada via OpenRouter (/api/v1/audio/transcriptions),
 * usando EXCLUSIVAMENTE OPENROUTER_TRANSCRIPTION_MODEL (sem fallback silencioso para modelos pagos).
 */
export async function transcribeAudioWithOpenRouter(
  audioBuffer: Buffer,
  format: string,
  opts: { timeoutMs?: number; fetchImpl?: typeof fetch } = {}
): Promise<{ text: string; model: string; latencyMs: number }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new AIError("OPENROUTER_API_KEY não configurada.", 500, false, "auth");
  }

  const { transcriptionModel } = getAIModelsConfig();
  const fetchFn = opts.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 45_000);
  const started = Date.now();

  try {
    const res = await fetchFn(OPENROUTER_TRANSCRIPTION_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://www.usepropoz.com.br",
        "X-Title": "Propoz",
      },
      body: JSON.stringify({
        model: transcriptionModel,
        input_audio: {
          data: audioBuffer.toString("base64"),
          format,
        },
      }),
    });

    const latencyMs = Date.now() - started;
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      const classified = classifyHttpError(res.status, errText, transcriptionModel);
      const isCreditsRequired = res.status === 402;
      logAIEvent({
        task: "audio_transcription",
        model: transcriptionModel,
        latencyMs,
        usedFallback: false,
        ok: false,
        errorCode: isCreditsRequired ? "credits_required" : classified.code,
      });
      throw new AIError(
        isCreditsRequired
          ? `O modelo de transcrição configurado (${transcriptionModel}) no OpenRouter exige saldo mínimo de áudio (HTTP 402). Use o transcritor local gratuito, o ditado ao vivo ou configure GROQ_API_KEY.`
          : `O modelo de transcrição configurado (${transcriptionModel}) está indisponível no momento no catálogo OpenRouter. Use o ditado ao vivo no microfone ou cole a mensagem.`,
        503,
        false,
        "unavailable"
      );
    }

    const data = (await res.json()) as { text?: string; transcript?: string };
    const text = (data.text || data.transcript || "").trim();
    if (!text) {
      throw new AIError("A transcrição retornou vazia.", 502, false, "unavailable");
    }

    logAIEvent({
      task: "audio_transcription",
      model: transcriptionModel,
      latencyMs,
      usedFallback: false,
      ok: true,
    });
    return { text, model: transcriptionModel, latencyMs };
  } catch (err) {
    if (err instanceof AIError) throw err;
    logAIEvent({
      task: "audio_transcription",
      model: transcriptionModel,
      latencyMs: Date.now() - started,
      usedFallback: false,
      ok: false,
      errorCode: (err as Error)?.name === "AbortError" ? "timeout" : "unavailable",
    });
    throw new AIError(
      `Falha ao transcrever com ${transcriptionModel}. Use o ditado ao vivo no microfone ou cole a mensagem.`,
      503,
      false,
      "unavailable"
    );
  } finally {
    clearTimeout(timer);
  }
}
