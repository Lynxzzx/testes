import type { PublicProposalData } from "@/lib/public-proposal-loader";

/**
 * Gera a proposta de demonstração com data de emissão e validade sempre atualizadas.
 * Todos os dados (marca, contato, CNPJ) são claramente fictícios e ilustrativos.
 */
export function getDemoProposal(): PublicProposalData {
  const now = new Date();
  const validUntil = new Date(now.getTime() + 7 * 86_400_000);
  const fmt = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return {
    id: "demo-cafeteria-origem",
    title: "Identidade Visual & Site — Cafeteria Exemplo",
    clientName: "Cliente Exemplo",
    status: "sent",
    createdAt: now.toISOString(),
    watermark: false,
    demoAudioText:
      "Oi! Esta é uma proposta de demonstração. Role para conhecer as opções de pacote, toque para selecionar uma delas e teste o botão Aprovar em 1 clique direto pelo celular!",
    company: {
      name: "Studio Exemplo · Demonstração",
      cnpj: "Dados fictícios (apenas demonstração)",
      email: "exemplo@usepropoz.com.br",
      phone: "",
      website: "usepropoz.com.br/demo",
      address: "Exemplo ilustrativo",
      responsible: "Equipe Exemplo",
      brandColor: "#4f46e5",
    },
    content: `# Identidade Visual & Site — Cafeteria Exemplo

*Proposta demonstrativa preparada em ${fmt.format(now)} · válida até ${fmt.format(validUntil)}*

## 1. Resumo Executivo

A abertura da **Cafeteria Exemplo** pede uma identidade clara e um site pensado para o celular — fazendo o cliente da região encontrar o espaço no Google, ver o cardápio sem dificuldade e chamar no WhatsApp em 1 toque.

## 2. O Que Vamos Entregar (Escopo Protegido)

* **Identidade Visual Completa:** logotipo principal, variação circular para selos/copos, paleta de cores, tipografias e manual prático de uso.
* **Embalagens & Cardápio Digital:** arte pronta para gráfica de copo térmico, saco de delivery, adesivo lacre e cardápio interativo para QR Code.
* **Site Profissional Rápido:** página otimizada para celular com localização, horários e botão direto pro WhatsApp.
* **Rodadas de Ajuste Protegidas:** até **2 rodadas de revisão estruturada** por etapa incluídas, evitando retrabalho.

## 3. Escolha a Opção Ideal

| Pacote | O que está incluso | Investimento |
| :--- | :--- | :--- |
| **Básica** | Logotipo principal, paleta de cores, tipografia e guia rápido de uso | **R$ 1.800,00** |
| **Recomendada ⭐** | Identidade completa + cardápio digital + artes de copo e sacola + manual da marca | **R$ 3.400,00** |
| **Completa** | Tudo da Recomendada + site profissional com WhatsApp + Google Meu Negócio | **R$ 5.200,00** |

## 4. Cronograma de Execução

| Etapa | Entregáveis | Prazo |
| :--- | :--- | :--- |
| **Imersão & Direção Criativa** | Reunião de alinhamento e painel de referências | Semana 1 |
| **Identidade Visual** | Apresentação do logotipo, cores e tipografias | Semana 2 |
| **Embalagens & Cardápio** | Ajustes finais e fechamento de arquivos | Semana 3 |
| **Site & Entrega Final** | Publicação no ar e arquivos organizados | Semana 4 |

## 5. Detalhamento da Opção Recomendada

| Item | Entrega | Valor |
| :--- | :--- | ---: |
| **Direção Criativa & Logotipo** | Conceito exclusivo, versões horizontais e ícone | R$ 1.400,00 |
| **Embalagens & Papelaria** | Copo, sacola delivery, adesivo e cartão fidelidade | R$ 1.100,00 |
| **Cardápio Digital QR Code** | Layout limpo pronto para abrir no celular | R$ 900,00 |
| **Total** | **Pacote Recomendado Completo** | **R$ 3.400,00** |

> **Condição Especial de Exemplo:** Aprovando em até **3 dias** (até ${fmt.format(
      new Date(now.getTime() + 3 * 86_400_000)
    )}), este exemplo ilustra como destacar um bônus de fechamento rápido com a cor da sua marca.

## 6. Condições Comerciais & Próximos Passos

* **Pagamento (exemplo):** 40% na aprovação e 60% na entrega final.
* **Validade:** válida até **${fmt.format(validUntil)}** (7 dias a partir da emissão).
* **Para testar agora:** toque em um dos pacotes acima e clique em **Aprovar Proposta** logo abaixo — no modo demonstração você pode simular o aceite sem preencher dados reais.`,
  };
}

export const DEMO_PROPOSAL: PublicProposalData = getDemoProposal();
