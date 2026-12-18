import { dinheiro, paisDoLead, precoNoPais } from "./paises";
import { contextoZap, ETAPAS, linkWhatsApp, telefoneWhatsApp, type Etapa, type MensagemPronta, textoMsg } from "./prontas";
import { POTENCIAL } from "./catalogo";
import { adicionarContato, alterarLead } from "./store";
import type { Lead } from "./types";

/* ---------- Datas ---------- */

export const hojeISO = () => dataISO(new Date());
export function dataISO(d: Date) {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function somarDias(dias: number, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate() + dias);
  return dataISO(d);
}
export function diasEntre(a: string, b: string) {
  return Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 86400000);
}
export function dataCurta(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

/* ---------- Mensagens ---------- */

const TODAS = ETAPAS.flatMap((e) => e.mensagens.map((m) => ({ etapa: e, msg: m })));
export const mensagemPorId = (id: string) => TODAS.find((x) => x.msg.id === id) ?? TODAS[0];
export const todasMensagens = TODAS;

/* ---------- Roteiro passo a passo ---------- */

export type RotaId = "conversa" | "direto";

export interface Passo {
  msg: string;
  nome: string;
  dica: string;
}

export const ROTEIROS: Record<RotaId, { nome: string; passos: Passo[] }> = {
  conversa: {
    nome: "Conversando",
    passos: [
      { msg: "rot-abordagem", nome: "Oi", dica: "" },
      { msg: "rot-duvida", nome: "Dúvida?", dica: "" },
      { msg: "rot-apresentacao", nome: "A dúvida", dica: "" },
      { msg: "rot-permissao", nome: "Mostrar", dica: "" },
      { msg: "rot-modelo", nome: "Modelo", dica: "" },
      { msg: "rot-explica", nome: "Incluído", dica: "" },
      { msg: "rot-valor", nome: "Valor", dica: "" },
      { msg: "fechamento", nome: "Fechar", dica: "" },
    ],
  },
  direto: {
    nome: "Direto",
    passos: [
      { msg: "primeira-direta", nome: "Oi", dica: "" },
      { msg: "rot-modelo", nome: "Modelo", dica: "" },
      { msg: "rot-explica", nome: "Incluído", dica: "" },
      { msg: "rot-valor", nome: "Valor", dica: "" },
      { msg: "fechamento", nome: "Fechar", dica: "" },
    ],
  },
};

export const FOLLOWUPS = ["follow-2dias", "follow-semana", "follow-ultima"];

const enviadosDe = (lead: Lead) => new Set(lead.contatos.map((c) => c.msgId).filter(Boolean) as string[]);

/** Em que passo do roteiro o lead está: o primeiro que ainda não foi enviado. */
export function passoAtual(lead: Lead, rota: RotaId = lead.roteiro ?? "conversa") {
  const enviados = enviadosDe(lead);
  const passos = ROTEIROS[rota].passos;
  const i = passos.findIndex((p) => !enviados.has(p.msg));
  return { rota, indice: i === -1 ? passos.length - 1 : i, concluido: i === -1, enviados };
}

/** Mensagem que o botão do WhatsApp manda: a próxima do roteiro ainda não enviada. */
export function proximaMensagemId(lead: Lead) {
  const p = passoAtual(lead);
  return p.concluido ? sugestao(lead).msg.id : ROTEIROS[p.rota].passos[p.indice].msg;
}

/** Lembrete para quem não respondeu: o próximo follow-up ainda não enviado. */
export function proximoLembrete(lead: Lead) {
  const enviados = enviadosDe(lead);
  return FOLLOWUPS.find((id) => !enviados.has(id)) ?? "recuperacao";
}

function diasDesdeUltimoEnvio(lead: Lead) {
  const ultimos = lead.contatos.filter((c) => c.msgId).map((c) => c.data);
  if (!ultimos.length) return null;
  const ultimo = ultimos.sort().at(-1)!;
  return diasEntre(ultimo.slice(0, 10), hojeISO());
}

/** Escolhe a mensagem que faz sentido agora, pelo roteiro, pela etapa e pelo que já foi enviado. */
export function sugestao(lead: Lead): { etapa: Etapa; msg: MensagemPronta } {
  const enviados = enviadosDe(lead);
  const primeiroNaoEnviado = (ids: string[], senao: string) => ids.find((id) => !enviados.has(id)) ?? senao;
  let id: string;
  switch (lead.status) {
    case "fechado":
      id = primeiroNaoEnviado(["pos-entrega", "pos-30dias", "pos-indicacao"], "pos-indicacao");
      break;
    case "perdido":
    case "sem-retorno":
      id = "recuperacao";
      break;
    case "reuniao":
      id = primeiroNaoEnviado(["reuniao-confirmar", "rot-explica", "rot-valor"], "proposta-cobrar");
      break;
    case "proposta":
      id = enviados.has("rot-valor") || enviados.has("proposta-envio") ? primeiroNaoEnviado(["proposta-cobrar"], "fechamento") : "rot-valor";
      break;
    default: {
      const dias = diasDesdeUltimoEnvio(lead);
      // Mandou e a pessoa sumiu por 2 dias ou mais: lembrete. Senão, o próximo passo do roteiro.
      if (lead.status === "contatado" && dias !== null && dias >= 2) id = proximoLembrete(lead);
      else id = ROTEIROS[lead.roteiro ?? "conversa"].passos[passoAtual(lead).indice].msg;
    }
  }
  return mensagemPorId(id);
}

/** Quantos dias esperar até o próximo contato depois de cada mensagem. */
const ESPERA: Record<string, number | null> = {
  "rot-abordagem": 1,
  "rot-duvida": 1,
  "rot-apresentacao": 1,
  "rot-permissao": 1,
  "rot-modelo": 2,
  "rot-explica": 2,
  "rot-valor": 2,
  "inicio-ola": 1,
  "inicio-apresentando": 1,
  "inicio-elogio": 1,
  "gancho-site": 1,
  "gancho-clientes": 1,
  "gancho-ideia": 2,
  "primeira-direta": 2,
  "follow-2dias": 5,
  "follow-semana": 7,
  "follow-ultima": null,
  "follow-valor": 3,
  "resposta-explicar": 2,
  "resposta-preco": 2,
  "resposta-como-funciona": 2,
  "demo-envio": 2,
  "demo-cobrar": 3,
  "proposta-envio": 3,
  "proposta-cobrar": 4,
  fechamento: 3,
  "reuniao-convite": 2,
  "reuniao-confirmar": null,
  "pos-entrega": 30,
  "pos-30dias": 30,
  "pos-indicacao": null,
  recuperacao: 30,
};

export const ctxDoLead = (lead: Lead, vendedor: string) => contextoZap(lead, vendedor, lead.valor ?? sugerirPreco(lead).sugerido);

export function textoDaMensagem(lead: Lead, msgId: string, vendedor: string) {
  return textoMsg(mensagemPorId(msgId).msg, ctxDoLead(lead, vendedor));
}

/** Etapa em que o lead passa a estar depois de cada mensagem do roteiro. */
const AVANCA: Record<string, Lead["status"]> = {
  "rot-modelo": "interessado",
  "rot-valor": "proposta",
  "proposta-envio": "proposta",
  "reuniao-convite": "interessado",
  fechamento: "fechado",
};
const ORDEM: Lead["status"][] = ["novo", "contatado", "interessado", "reuniao", "proposta", "fechado"];

/** Registra o envio no histórico e agenda o próximo contato. Chamado ao clicar no botão do WhatsApp. */
export function registrarEnvio(lead: Lead, msgId: string) {
  const { etapa, msg } = mensagemPorId(msgId);
  const espera = msgId in ESPERA ? ESPERA[msgId] : 3;
  const alvo = AVANCA[msgId];
  if (alvo && lead.status !== "perdido" && lead.status !== "sem-retorno" && ORDEM.indexOf(alvo) > ORDEM.indexOf(lead.status)) {
    alterarLead(lead.id, (l) => ({
      ...l,
      status: alvo,
      valor: alvo === "proposta" || alvo === "fechado" ? l.valor ?? sugerirPreco(l).sugerido : l.valor,
    }));
  }
  adicionarContato(
    lead.id,
    {
      data: new Date().toISOString(),
      tipo: "whatsapp",
      resumo: `Enviou no WhatsApp: ${etapa.nome}, ${msg.titulo.replaceAll('"', "")}`,
      msgId,
    },
    { proximoContato: espera === null ? undefined : somarDias(espera) },
  );
}

export const linkZap = (lead: Lead, texto: string) => linkWhatsApp(lead.telefone, texto);
export const temWhatsApp = (lead: Lead) => Boolean(telefoneWhatsApp(lead.telefone));

export function linkMaps(lead: Lead) {
  if (lead.mapa) return lead.mapa;
  const q = [lead.empresa, lead.endereco, lead.cidade].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function linkTelefone(lead: Lead) {
  const d = lead.telefone.replace(/\D/g, "");
  return d ? `tel:+${d.length <= 11 ? `55${d}` : d}` : "";
}

export function linkInstagram(lead: Lead) {
  const h = lead.instagram.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "");
  return h ? `https://instagram.com/${h}` : "";
}

export function linkSite(url: string) {
  if (!url) return "";
  return /^https?:\/\//.test(url) ? url : `https://${url}`;
}

/* ---------- Fila do dia ---------- */

export type Motivo = "novo" | "retorno" | "atrasado";

/** Data em que o lead deve ser chamado de novo (ou null se não há nada agendado). */
export function proximoEfetivo(lead: Lead): string | null {
  if (lead.proximoContato) return lead.proximoContato;
  if (lead.status === "perdido" || lead.status === "sem-retorno" || lead.status === "fechado") return null;
  if (lead.contatos.length === 0) return lead.status === "novo" ? hojeISO() : null;
  const ultimo = lead.contatos.reduce((a, c) => (c.data > a ? c.data : a), "");
  return somarDias(3, new Date(ultimo));
}

export interface ItemFila {
  lead: Lead;
  motivo: Motivo;
  atraso: number;
}

export function filaDeHoje(leads: Lead[]): ItemFila[] {
  const hoje = hojeISO();
  const itens: ItemFila[] = [];
  for (const lead of leads) {
    if (lead.foraDoInicio) continue;
    const prox = proximoEfetivo(lead);
    if (!prox || prox > hoje) continue;
    const atraso = diasEntre(prox, hoje);
    const motivo: Motivo = lead.contatos.length === 0 ? "novo" : atraso > 0 ? "atrasado" : "retorno";
    itens.push({ lead, motivo, atraso });
  }
  const peso = { atrasado: 0, retorno: 1, novo: 2 };
  // últimos prospectados primeiro
  return itens.sort(
    (a, b) =>
      (b.lead.criadoEm || "").localeCompare(a.lead.criadoEm || "") ||
      peso[a.motivo] - peso[b.motivo] ||
      b.atraso - a.atraso ||
      qualificar(b.lead).pontos - qualificar(a.lead).pontos ||
      a.lead.empresa.localeCompare(b.lead.empresa),
  );
}

export function adiar(lead: Lead, dias = 1) {
  alterarLead(lead.id, (l) => ({ ...l, proximoContato: somarDias(dias) }));
}

/* ---------- Temperatura (qualificação) ---------- */

export interface DadosQualificacao {
  site: string;
  siteStatus?: Lead["siteStatus"];
  nota?: number | null;
  avaliacoes?: number | null;
  telefone: string;
  instagram: string;
  segmento: Lead["segmento"];
  infoPublica?: string;
}

export type Temperatura = "quente" | "morno" | "frio";

export interface Qualificacao {
  pontos: number;
  temperatura: Temperatura;
  motivos: string[];
}

export function ehCelular(tel: string) {
  const n = telefoneWhatsApp(tel);
  return n.length === 13 && n[4] === "9";
}

/** Tira nota e avaliações do texto "Nota 4,8 no Google com 57 avaliações" de leads antigos. */
function lerGoogle(d: DadosQualificacao) {
  let nota = d.nota ?? null;
  let avaliacoes = d.avaliacoes ?? null;
  if ((nota === null || avaliacoes === null) && d.infoPublica) {
    const m = d.infoPublica.match(/Nota (\d[.,]\d)[^0-9]*?(?:com (\d+) avalia)?/i);
    if (m) {
      nota ??= Number(m[1].replace(",", "."));
      if (m[2]) avaliacoes ??= Number(m[2]);
    }
  }
  return { nota, avaliacoes };
}

/**
 * Quanto vale a pena chamar essa empresa agora, de 0 a 100.
 * Pesa: não ter site, ser bem avaliada e movimentada no Google, ter celular para WhatsApp,
 * ter Instagram ativo e estar num nicho que costuma investir em site.
 */
export function qualificar(d: DadosQualificacao): Qualificacao {
  const motivos: string[] = [];
  let p = 0;
  const status = d.site ? d.siteStatus ?? "ok" : "nao-encontrado";
  if (status === "nao-encontrado") { p += 30; motivos.push("Não tem site"); }
  else if (status === "desatualizado") { p += 18; motivos.push("Site desatualizado"); }

  const { nota, avaliacoes } = lerGoogle(d);
  if (nota !== null) {
    if (nota >= 4.5) { p += 15; motivos.push(`Nota ${String(nota).replace(".", ",")} no Google`); }
    else if (nota >= 4) { p += 10; motivos.push(`Nota ${String(nota).replace(".", ",")} no Google`); }
  } else p += 4;
  if (avaliacoes !== null) {
    if (avaliacoes >= 100) { p += 15; motivos.push(`${avaliacoes} avaliações, negócio movimentado`); }
    else if (avaliacoes >= 30) { p += 10; motivos.push(`${avaliacoes} avaliações`); }
    else if (avaliacoes >= 10) p += 5;
  }

  if (ehCelular(d.telefone)) { p += 12; motivos.push("Celular para WhatsApp"); }
  else if (telefoneWhatsApp(d.telefone)) p += 5;

  if (d.instagram) { p += 8; motivos.push("Tem Instagram"); }

  const pot = POTENCIAL[d.segmento] ?? 2;
  p += pot === 3 ? 20 : pot === 2 ? 12 : 5;
  if (pot === 3) motivos.push("Nicho que costuma investir em site");

  const pontos = Math.min(100, p);
  return { pontos, temperatura: pontos >= 70 ? "quente" : pontos >= 45 ? "morno" : "frio", motivos };
}

export const qualificarLead = (l: Lead) => qualificar(l);

/* ---------- Sugestão de preço ---------- */

/** Faixa de preço por serviço (R$). Tudo entre R$ 700 e R$ 900, a maioria entre 700 e 800 (+ R$ 40/ano do domínio, sem mensalidade). */
export const PRECO_BASE: Record<Lead["servicoInteresse"], { min: number; max: number; mensal?: boolean; nota: string }> = {
  "landing-page": { min: 700, max: 800, nota: "landing page" },
  site: { min: 700, max: 900, nota: "site institucional" },
  "loja-virtual": { min: 800, max: 900, nota: "loja virtual" },
  sistema: { min: 750, max: 900, nota: "agenda online" },
  "trafego-pago": { min: 700, max: 1200, mensal: true, nota: "gestão mensal de anúncios" },
};

export { parcelado, PARCELAS } from "./parcelas";

const CIDADES_GRANDES = [
  "são paulo", "rio de janeiro", "belo horizonte", "brasília", "curitiba", "porto alegre", "salvador", "recife",
  "fortaleza", "goiânia", "campinas", "florianópolis", "vitória", "manaus", "belém", "santos", "são bernardo",
  "santo andré", "são caetano", "osasco", "guarulhos", "barueri", "niterói", "ribeirão preto", "sorocaba",
  "são josé dos campos", "joinville", "uberlândia", "londrina", "maringá", "natal", "joão pessoa", "maceió",
  "são luís", "teresina", "campo grande", "cuiabá", "aracaju",
];

export type NivelPotencial = "alto" | "medio" | "baixo";

export interface Preco {
  sugerido: number;
  min: number;
  max: number;
  mensal: boolean;
  potencial: NivelPotencial;
  fatores: string[];
}

const arredondar = (v: number) => Math.round(v / 50) * 50;

/** Valor "quebrado" (ex.: 747, 787, 837) em vez de redondo, sempre entre 707 e 897. Muda um pouco de lead para lead. */
function valorQuebrado(v: number, semente: string) {
  let h = 0;
  for (const ch of semente) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const dezena = Math.floor(v / 10) * 10 + ((h % 3) - 1) * 10; // ±10
  return Math.min(897, Math.max(707, dezena + 7));
}

/**
 * Quanto cobrar por esse lead, entre R$ 700 e R$ 900.
 * O potencial (0 a 100%) posiciona o preço dentro da faixa do serviço:
 * nicho, cidade grande, tamanho do negócio no Google, reputação e Instagram.
 */
export function sugerirPreco(lead: Lead): Preco {
  const base = PRECO_BASE[lead.servicoInteresse];
  const fatores: string[] = [];
  let pot = 0;

  // o nicho pesa mais: é o que mais diz quanto o cliente pode pagar
  const nicho = POTENCIAL[lead.segmento] ?? 2;
  if (nicho === 3) { pot += 0.5; fatores.push("nicho de ticket alto"); }
  else if (nicho === 2) { pot += 0.3; fatores.push("nicho de ticket médio"); }
  else { pot += 0.1; fatores.push("nicho de ticket baixo"); }

  if (CIDADES_GRANDES.some((c) => lead.cidade.toLowerCase().includes(c))) { pot += 0.15; fatores.push("cidade grande"); }

  const { avaliacoes, nota } = lerGoogle(lead);
  if (avaliacoes !== null && avaliacoes >= 150) { pot += 0.25; fatores.push(`${avaliacoes} avaliações`); }
  else if (avaliacoes !== null && avaliacoes >= 50) { pot += 0.15; fatores.push(`${avaliacoes} avaliações`); }
  else if (avaliacoes !== null && avaliacoes >= 10) pot += 0.05;
  if (nota !== null && nota >= 4.7 && (avaliacoes ?? 0) >= 30) { pot += 0.1; fatores.push("ótima reputação"); }
  if (lead.instagram) pot += 0.05;

  pot = Math.max(0, Math.min(1, pot));
  const pais = paisDoLead(lead);
  const bruto = Math.min(900, Math.max(700, base.min + (base.max - base.min) * pot));
  const sugerido = pais.id === "BR" ? valorQuebrado(bruto, lead.id || lead.empresa) : precoNoPais(arredondar(bruto), pais);
  return {
    sugerido,
    min: precoNoPais(base.min, pais),
    max: precoNoPais(base.max, pais),
    mensal: Boolean(base.mensal),
    potencial: pot >= 0.65 ? "alto" : pot >= 0.35 ? "medio" : "baixo",
    fatores,
  };
}

export const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Valor na moeda do país do lead (R$, US$, £, €...). */
export const valorTexto = (lead: Lead, v: number) => (paisDoLead(lead).id === "BR" ? reais(v) : dinheiro(v, paisDoLead(lead)));

/* ---------- Métricas ---------- */

export type Periodo = "hoje" | "semana" | "mes" | "tudo";

export function inicioPeriodo(p: Periodo): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (p === "hoje") return d.toISOString();
  if (p === "semana") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  else if (p === "mes") d.setDate(1);
  else return "";
  return d.toISOString();
}

export interface Metricas {
  mensagens: number;
  chamados: number;
  responderam: number;
  reunioes: number;
  propostas: number;
  fechados: number;
  faturado: number;
  ticketMedio: number;
  emNegociacao: number;
  porNicho: { segmento: Lead["segmento"]; chamados: number; fechados: number; faturado: number }[];
  porDia: { dia: string; mensagens: number }[];
}

export function calcularMetricas(leads: Lead[], periodo: Periodo): Metricas {
  const ini = inicioPeriodo(periodo);
  const noPeriodo = (iso?: string) => Boolean(iso) && (!ini || iso! >= ini);
  let mensagens = 0;
  const chamadosSet = new Set<string>();
  const dias = new Map<string, number>();
  const nicho = new Map<Lead["segmento"], { chamados: number; fechados: number; faturado: number }>();
  const n = (s: Lead["segmento"]) => nicho.get(s) ?? nicho.set(s, { chamados: 0, fechados: 0, faturado: 0 }).get(s)!;

  let responderam = 0, reunioes = 0, propostas = 0, fechados = 0, faturado = 0, emNegociacao = 0;

  for (const l of leads) {
    const envios = l.contatos.filter((c) => noPeriodo(c.data) && (c.tipo === "whatsapp" || c.tipo === "ligacao" || c.tipo === "instagram" || c.tipo === "email"));
    mensagens += envios.length;
    for (const c of envios) {
      const dia = c.data.slice(0, 10);
      dias.set(dia, (dias.get(dia) ?? 0) + 1);
    }
    if (envios.length) { chamadosSet.add(l.id); n(l.segmento).chamados++; }
    const m = l.marcos ?? {};
    if (noPeriodo(m.interessado)) responderam++;
    if (noPeriodo(m.reuniao)) reunioes++;
    if (noPeriodo(m.proposta)) propostas++;
    // Os totais em R$ somam só os leads do Brasil (os de fora estão em outra moeda).
    const emReais = paisDoLead(l).id === "BR";
    if (l.status === "fechado" && noPeriodo(m.fechado)) {
      fechados++;
      if (emReais) faturado += l.valor ?? 0;
      n(l.segmento).fechados++;
      if (emReais) n(l.segmento).faturado += l.valor ?? 0;
    }
    if (emReais && (l.status === "interessado" || l.status === "reuniao" || l.status === "proposta") && noPeriodo(m[l.status] ?? l.criadoEm)) {
      emNegociacao += l.valor ?? sugerirPreco(l).sugerido;
    }
  }

  const porDia: Metricas["porDia"] = [];
  for (let i = 13; i >= 0; i--) {
    const dia = somarDias(-i);
    porDia.push({ dia, mensagens: dias.get(dia) ?? 0 });
  }

  return {
    mensagens,
    chamados: chamadosSet.size,
    responderam,
    reunioes,
    propostas,
    fechados,
    faturado,
    ticketMedio: fechados ? Math.round(faturado / fechados) : 0,
    emNegociacao,
    porNicho: [...nicho.entries()].map(([segmento, v]) => ({ segmento, ...v })).filter((x) => x.chamados || x.fechados).sort((a, b) => b.fechados - a.fechados || b.chamados - a.chamados),
    porDia,
  };
}

/* ---------- Fases da conversa (quadro) ---------- */

export interface Fase {
  id: string;
  nome: string;
  msgs: string[]; // mensagens que colocam o lead nesta fase
}

/** Colunas do quadro: o lead fica na fase da última mensagem do roteiro que você mandou. */
export const FASES: Fase[] = [
  { id: "chamar", nome: "Para chamar", msgs: [] },
  { id: "abordagem", nome: "Abordagem", msgs: ["rot-abordagem", "rot-duvida", "inicio-ola", "inicio-apresentando", "inicio-elogio"] },
  { id: "apresentacao", nome: "Apresentação", msgs: ["rot-apresentacao", "primeira-direta", "gancho-site", "gancho-clientes"] },
  { id: "mostrar", nome: "Mostrar ideia", msgs: ["rot-permissao", "gancho-ideia"] },
  { id: "modelo", nome: "Modelo enviado", msgs: ["rot-modelo", "demo-envio", "resposta-explicar"] },
  { id: "explicacao", nome: "Explicação", msgs: ["rot-explica", "reuniao-convite", "reuniao-confirmar"] },
  { id: "valor", nome: "Valor enviado", msgs: ["rot-valor", "proposta-envio", "proposta-cobrar"] },
  { id: "fechado", nome: "Fechado", msgs: ["fechamento"] },
];

export function faseDoLead(lead: Lead): number {
  if (lead.status === "fechado") return FASES.length - 1;
  const enviados = new Set(lead.contatos.map((c) => c.msgId).filter(Boolean) as string[]);
  let fase = 0;
  FASES.forEach((f, i) => {
    if (f.msgs.some((m) => enviados.has(m))) fase = i;
  });
  return fase;
}

export type Pendencia = "enviar" | "aguardar" | "lembrete" | "fechado" | "perdido";

/** O que precisa ser feito com o lead agora, em uma frase curta. */
export function oQueFazer(lead: Lead): { tipo: Pendencia; texto: string } {
  if (lead.status === "perdido") return { tipo: "perdido", texto: "Não fechou" };
  if (lead.status === "sem-retorno") return { tipo: "perdido", texto: "Sem retorno" };
  const prox = sugestao(lead).msg;
  if (lead.status === "fechado") return { tipo: "fechado", texto: `Pós-venda: ${prox.titulo.replaceAll('"', "").toLowerCase()}` };
  const dias = diasDesdeUltimoEnvio(lead);
  if (dias === null) return { tipo: "enviar", texto: "Mandar a abordagem" };
  if (dias === 0) return { tipo: "aguardar", texto: "Aguardando resposta" };
  if (dias >= 2 && FOLLOWUPS.includes(prox.id)) return { tipo: "lembrete", texto: `Sem resposta há ${dias} dias` };
  return { tipo: "enviar", texto: `Enviar: ${prox.titulo.replaceAll('"', "").toLowerCase()}` };
}
