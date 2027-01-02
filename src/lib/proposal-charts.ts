import type { Tokens } from "marked";

export type InvestmentSlice = {
  label: string;
  amount: number;
  formatted: string;
  percentage: number;
};

export type TimelineBar = {
  label: string;
  periodLabel: string;
  startUnit: number;
  endUnit: number;
};

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

/**
 * Lei de Postel: aceita entradas flexíveis de preços digitados por humanos
 * ("1.800", "1800", "1800,50", "R$ 1.800,00", "1,8 mil", "2 mil", "1.5k", "2k")
 * e converte para número limpo em reais.
 */
export function parseFlexiblePriceInput(raw: string): number | null {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;

  // Ex.: "1,8 mil", "2 mil", "1.5k", "2k"
  const multMatch = cleaned.match(/([\d.,]+)\s*(mil|k)\b/i);
  if (multMatch) {
    const normalized = multMatch[1].replace(/\./g, "").replace(",", ".");
    const base = Number.parseFloat(normalized);
    if (Number.isFinite(base) && base >= 0) {
      return Math.round(base * 1000 * 100) / 100;
    }
  }

  // Remove R$ e espaços internos
  const stripped = cleaned.replace(/R\$\s*/gi, "").trim();
  // Se tiver vírgula decimal brasileira (ex: 1.800,50 ou 1800,50)
  if (/^\d{1,3}(\.\d{3})*,\d{1,2}$/.test(stripped) || /^\d+,\d{1,2}$/.test(stripped)) {
    const val = Number.parseFloat(stripped.replace(/\./g, "").replace(",", "."));
    return Number.isFinite(val) && val >= 0 ? val : null;
  }
  // Se tiver separador de milhar com ponto (ex: 1.800 ou 12.500)
  if (/^\d{1,3}(\.\d{3})+$/.test(stripped)) {
    const val = Number.parseFloat(stripped.replace(/\./g, ""));
    return Number.isFinite(val) && val >= 0 ? val : null;
  }
  // Número simples com ou sem ponto decimal (ex: 1800 ou 1800.50)
  const fallbackMatch = stripped.match(/(\d+(?:\.\d+)?)/);
  if (fallbackMatch) {
    const val = Number.parseFloat(fallbackMatch[1]);
    return Number.isFinite(val) && val >= 0 ? val : null;
  }
  return null;
}

/**
 * Extrai valor numérico em reais de uma string como "R$ 7.500,00", "R$ 1.200",
 * "R$ 1,5 mil" ou "R$ 2k" (sem confundir com textos como "Semana 2" ou anos).
 */
export function parseBrlAmount(raw: string): number | null {
  const cleaned = raw.replace(/\s+/g, " ").trim();

  // Ex.: "R$ 1,5 mil", "R$ 2k"
  const brlMult = cleaned.match(/R\$\s*([\d.,]+)\s*(mil|k)\b/i);
  if (brlMult) {
    const base = Number.parseFloat(brlMult[1].replace(/\./g, "").replace(",", "."));
    if (Number.isFinite(base) && base > 0) return Math.round(base * 1000 * 100) / 100;
  }

  const match =
    cleaned.match(/R\$\s*([\d.]+(?:,\d{1,2})?)/i) ||
    cleaned.match(/\b(\d{1,3}(?:\.\d{3})+(?:,\d{2})?)\b/);
  if (!match) return null;
  const numStr = match[1].replace(/\./g, "").replace(",", ".");
  const value = Number.parseFloat(numStr);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function formatBrl(amount: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format(amount);
}

export type PackageOption = {
  name: string;
  description: string;
  priceText: string;
  amount: number | null;
  recommended: boolean;
};

/**
 * Detecta tabelas comparativas de 2 ou 3 pacotes (Básica / Recomendada / Completa)
 * para renderizar cartões lado a lado no desktop e empilhados no celular.
 */
export function extractPackagesComparison(
  headers: string[],
  rows: string[][]
): PackageOption[] | null {
  if (headers.length < 2 || rows.length < 2 || rows.length > 4) return null;

  const headerJoined = headers.join(" ").toLowerCase();
  const hasPackageHeader = /pacote|opç|opc|plano|nível|nivel/i.test(headerJoined);
  const packageRowCount = rows.filter((r) =>
    /b[áa]sic|essencial|recomendad|intermedi|complet|premium|avançad/i.test(
      stripMarkdown(r[0] ?? "")
    )
  ).length;

  if (!hasPackageHeader && packageRowCount < 2) return null;
  if (packageRowCount < 2) return null;

  return rows.map((row) => {
    const rawName = stripMarkdown(row[0] ?? "");
    const recommended = /recomendad|⭐|ideal|mais escolh/i.test(rawName);
    const cleanName = rawName.replace(/⭐/g, "").trim();
    const description = row.length >= 3 ? stripMarkdown(row[1] ?? "") : "";
    const priceText = stripMarkdown(row[row.length - 1] ?? "");
    const amount = parseBrlAmount(priceText);
    return {
      name: cleanName || "Opção",
      description,
      priceText,
      amount,
      recommended,
    };
  });
}

/**
 * Analisa uma tabela Markdown e, se for uma tabela de Investimento (com valores R$),
 * retorna as fatias percentuais de cada item para renderizar um gráfico de distribuição.
 */
export function extractInvestmentChart(
  headers: string[],
  rows: string[][]
): { items: InvestmentSlice[]; total: number } | null {
  if (headers.length < 2 || rows.length < 2) return null;
  if (extractPackagesComparison(headers, rows)) return null;

  const headerJoined = headers.join(" ").toLowerCase();
  const looksLikeInvestment =
    /valor|investimento|preço|preco|custo|total|orçamento|orcamento|r\$/i.test(headerJoined) ||
    rows.some((r) => r.some((cell) => /R\$\s*\d/i.test(cell)));

  if (!looksLikeInvestment) return null;

  const parsedRows: { label: string; amount: number; formatted: string }[] = [];

  for (const row of rows) {
    const firstCell = stripMarkdown(row[0] ?? "");
    if (!firstCell || /^(total|subtotal|soma|investimento total)\b/i.test(firstCell)) {
      continue;
    }

    // Procura a célula com valor monetário (geralmente a última coluna)
    let foundAmount: number | null = null;
    for (let c = row.length - 1; c >= 1; c--) {
      const amt = parseBrlAmount(row[c] ?? "");
      if (amt !== null) {
        foundAmount = amt;
        break;
      }
    }

    if (foundAmount !== null && foundAmount > 0) {
      parsedRows.push({
        label: firstCell,
        amount: foundAmount,
        formatted: formatBrl(foundAmount),
      });
    }
  }

  if (parsedRows.length < 2) return null;

  const total = parsedRows.reduce((sum, item) => sum + item.amount, 0);
  if (total <= 0) return null;

  return {
    total,
    items: parsedRows.map((item) => ({
      ...item,
      percentage: Math.round((item.amount / total) * 1000) / 10,
    })),
  };
}

/**
 * Analisa uma tabela Markdown de Cronograma e extrai intervalos (ex: "Semana 1", "Semanas 3-4")
 * para desenhar um gráfico Gantt / Timeline horizontal.
 */
export function extractTimelineChart(
  headers: string[],
  rows: string[][]
): { items: TimelineBar[]; maxUnit: number; unitName: string } | null {
  if (headers.length < 2 || rows.length < 2) return null;

  const headerJoined = headers.join(" ").toLowerCase();
  const looksLikeTimeline = /prazo|semana|etapa|cronograma|duração|duracao|período|periodo|mês|mes|dia/i.test(
    headerJoined
  );
  if (!looksLikeTimeline) return null;

  // Não confundir tabela de investimento com cronograma
  if (rows.some((r) => r.some((c) => /R\$\s*\d/i.test(c)))) return null;

  const items: TimelineBar[] = [];
  let maxUnit = 0;
  let unitName = "Semanas";
  let runningCursor = 1;

  for (const row of rows) {
    const label = stripMarkdown(row[0] ?? "");
    const rawPeriod = stripMarkdown(row[row.length - 1] ?? "");
    if (!label || !rawPeriod) continue;

    if (/dia/i.test(rawPeriod)) unitName = "Dias";
    else if (/mês|mes|meses/i.test(rawPeriod)) unitName = "Meses";

    // Ex: "Semanas 3-4", "Semana 2 a 3", "Semana 1"
    const rangeMatch = rawPeriod.match(/(\d+)\s*(?:-|–|a|até|ate)\s*(\d+)/i);
    const singleMatch = rawPeriod.match(/(\d+)/);

    let startUnit = runningCursor;
    let endUnit = runningCursor;

    if (rangeMatch) {
      const a = Number.parseInt(rangeMatch[1], 10);
      const b = Number.parseInt(rangeMatch[2], 10);
      startUnit = Math.min(a, b);
      endUnit = Math.max(a, b);
      runningCursor = endUnit + 1;
    } else if (singleMatch) {
      const n = Number.parseInt(singleMatch[1], 10);
      // Se for "Semana 2" (ordinal), começa e termina na 2; se for "2 semanas" (duração), soma ao cursor
      if (/^(semana|mês|mes|dia|etapa|fase)\s*\d+/i.test(rawPeriod)) {
        startUnit = n;
        endUnit = n;
        runningCursor = n + 1;
      } else {
        startUnit = runningCursor;
        endUnit = runningCursor + Math.max(1, n) - 1;
        runningCursor = endUnit + 1;
      }
    } else {
      continue;
    }

    if (endUnit > maxUnit) maxUnit = endUnit;
    items.push({ label, periodLabel: rawPeriod, startUnit, endUnit });
  }

  if (items.length < 2 || maxUnit <= 0 || maxUnit > 60) return null;
  return { items, maxUnit, unitName };
}

export function extractChartFromMarkedTable(table: Tokens.Table) {
  const headers = table.header.map((h) => h.text);
  const rows = table.rows.map((r) => r.map((c) => c.text));
  return {
    investment: extractInvestmentChart(headers, rows),
    timeline: extractTimelineChart(headers, rows),
  };
}

/**
 * Extrai o valor total de investimento de um documento Markdown (a partir da tabela de
 * Investimento ou linha de Total).
 */
export function extractProposalTotalBrl(markdown: string): number {
  if (!markdown) return 0;

  // 1. Procura linha de tabela com "**Total**" ou "Total" e um valor R$
  const lines = markdown.split("\n");
  for (const line of lines) {
    if (line.includes("|") && /\b(total|investimento total)\b/i.test(line)) {
      const cells = line
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      for (let i = cells.length - 1; i >= 0; i--) {
        const val = parseBrlAmount(cells[i]);
        if (val !== null && val > 0) return val;
      }
    }
  }

  // 2. Se for tabela comparativa de pacotes, retorna o valor da opção Recomendada (ou da primeira)
  let inInvestmentSection = false;
  let recommendedPkgVal = 0;
  let firstPkgVal = 0;
  let sum = 0;
  for (const line of lines) {
    if (/^##\s+/i.test(line)) {
      inInvestmentSection = /investimento|orçamento|orcamento|valores|preço/i.test(line);
      continue;
    }
    if (inInvestmentSection && line.includes("|") && !/^\s*\|[\s\-:|]+\|\s*$/.test(line)) {
      const cells = line
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      if (cells.length >= 2) {
        const val = parseBrlAmount(cells[cells.length - 1]);
        if (val !== null && val > 0) {
          if (/b[áa]sic|essencial|recomendad|complet|premium/i.test(cells[0])) {
            if (!firstPkgVal) firstPkgVal = val;
            if (/recomendad|⭐/i.test(cells[0])) recommendedPkgVal = val;
          } else {
            sum += val;
          }
        }
      }
    }
  }
  return recommendedPkgVal || firstPkgVal || sum;
}

/**
 * Extrai opções de pacote diretamente do Markdown no servidor ou cliente
 * para seleção interativa e validação antifraude no aceite.
 */
export function extractPackagesFromMarkdown(markdown: string): PackageOption[] {
  if (!markdown) return [];
  const lines = markdown.split(/\r?\n/);

  let i = 0;
  while (i < lines.length - 2) {
    const headerLine = lines[i].trim();
    const sepLine = lines[i + 1].trim();
    if (
      headerLine.includes("|") &&
      /^\|?[\s\-:|]+\|[\s\-:|]+\|?$/.test(sepLine)
    ) {
      const headers = headerLine
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      const rows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().includes("|")) {
        const cells = lines[j]
          .split("|")
          .map((c) => c.trim())
          .filter(Boolean);
        if (cells.length >= 2) rows.push(cells);
        j += 1;
      }
      const parsed = extractPackagesComparison(headers, rows);
      if (parsed && parsed.length >= 2) return parsed;
      i = j;
      continue;
    }
    i += 1;
  }

  return [];
}
