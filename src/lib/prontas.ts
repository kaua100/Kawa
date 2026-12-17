import { TERMO_MAPS, segmentoPorId, servicoPorId, type Segmento } from "./catalogo";
import { parcelado } from "./parcelas";
import { ajustarPT, dinheiro, horaNoPais, paisDoLead, SEG_EN, SEG_ES, type Lingua, type Pais } from "./paises";
import type { CategoriaId, Lead } from "./types";

/**
 * Mensagens prontas para enviar no WhatsApp.
 * Todas são preenchidas com os dados do lead e não deixam campos em branco.
 * Quando falta uma informação, a frase muda para não depender dela.
 */

export interface CtxZap {
  oi: string; // "Oi, Marina, tudo bem?" ou "Oi, tudo bem?"
  vc: string; // ", Marina" ou ""
  nome: string;
  euSou: string; // "Aqui é Kaua, da Mindstrat" ou "Aqui é da Mindstrat"
  empresa: string;
  cidade: string;
  seg: Segmento;
  servico: string;
  umServico: string;
  servicoResumo: string;
  site: string;
  siteStatus: Lead["siteStatus"];
  linkDemo: string;
  quandoReuniao: string; // " sábado, 14/11, às 10h" ou " no horário que combinamos"
  saudacao: string; // "Bom dia", "Boa tarde" ou "Boa noite"
  vendedorNome: string;
  termo: string; // "dentista", "barbearia"...
  preco: string; // "R$ 1.450"
  parcelas: string; // "12x de R$ 139 no cartão (total R$ 1.668)"
  dominio: string; // "clinicasorrisoviana"
  nota: number | null;
  avaliacoes: number | null;
  lingua: Lingua;
  pais: Pais;
  site_: string; // "clinicasorriso . com . br" (sem virar link no WhatsApp)
  insta: boolean; // lead tem Instagram
  ref: string; // "o consultório", "a barbearia"... (como chamar o negócio)
}

/** Como chamar o negócio na conversa, por nicho. */
const REF: Record<string, string> = {
  odontologia: "o consultório", "clinica-medica": "a clínica", petshop: "o pet shop", oficina: "a oficina",
  "estetica-automotiva": "a estética", advocacia: "o escritório", restaurante: "o restaurante",
  salao: "o salão", academia: "a academia", transportadora: "a transportadora", imobiliaria: "a imobiliária",
  "loja-local": "a loja", barbearia: "a barbearia", "clinica-estetica": "a clínica", psicologia: "o consultório",
  nutricionista: "o consultório", fisioterapia: "a clínica", contabilidade: "o escritório", construcao: "a construtora",
  buffet: "o buffet", "energia-solar": "a empresa", pousada: "a pousada", otica: "a ótica",
  "material-construcao": "a loja", vidracaria: "a vidraçaria", autopecas: "a loja", "loja-carros": "a loja",
  insulfilm: "a loja", "moveis-planejados": "a empresa", marmoraria: "a marmoraria",
  "assistencia-celular": "a assistência", pilates: "o estúdio", tatuagem: "o estúdio", autoescola: "a autoescola",
  dedetizadora: "a empresa", veterinaria: "a clínica", chaveiro: "o chaveiro", "ar-condicionado": "a empresa",
  lavanderia: "a lavanderia", "oficina-motos": "a oficina", munck: "a empresa",
};

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export function contextoZap(lead: Lead, vendedor: string, preco?: number): CtxZap {
  const pais = paisDoLead(lead);
  const lingua = pais.lingua;
  const nome = (lead.responsavel || "").trim().split(" ")[0] || "";
  const sv = servicoPorId(lead.servicoInteresse);
  const segBase = segmentoPorId(lead.segmento);
  const tr = lingua === "en" ? SEG_EN[lead.segmento] : lingua === "es" ? SEG_ES[lead.segmento] : null;
  const seg: Segmento = tr ? { ...segBase, plural: tr.plural, oQueMostrar: tr.mostrar } : lingua === "pt-PT" ? { ...segBase, plural: ajustarPT(segBase.plural), oQueMostrar: ajustarPT(segBase.oQueMostrar) } : segBase;
  const termoBR = TERMO_MAPS[lead.segmento] ?? segBase.nome;
  const dominio = lead.empresa.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30) || (lingua === "en" ? "yourbusiness" : lingua === "es" ? "tuempresa" : "suaempresa");
  const valor = preco || (pais.id === "BR" ? 1000 : pais.site[0]);
  const vend = vendedor.trim();
  const oi =
    lingua === "en" ? (nome ? `Hi ${nome}, how are you?` : "Hi, how are you?")
    : lingua === "es" ? (nome ? `Hola, ${nome}, ¿qué tal?` : "Hola, ¿qué tal?")
    : lingua === "pt-PT" ? (nome ? `Olá, ${nome}, tudo bem?` : "Olá, tudo bem?")
    : nome ? `Oi, ${nome}, tudo bem?` : "Oi, tudo bem?";
  const euSou =
    lingua === "en" ? (vend ? `This is ${vend} from Mindstrat` : "This is Mindstrat")
    : lingua === "es" ? (vend ? `Soy ${vend}, de Mindstrat` : "Te escribo de Mindstrat")
    : lingua === "pt-PT" ? (vend ? `Daqui fala ${vend}, da Mindstrat` : "Falo da Mindstrat")
    : vend ? `Aqui é ${vend}, da Mindstrat` : "Aqui é da Mindstrat";
  return {
    oi,
    vc: nome ? `, ${nome}` : "",
    nome,
    euSou,
    empresa: lead.empresa,
    cidade: lead.cidade.split("/")[0].trim(),
    seg,
    servico: sv.nome,
    umServico: `${sv.artigo} ${sv.nome}`,
    servicoResumo: sv.resumo,
    site: lead.site,
    siteStatus: lead.site ? lead.siteStatus : "nao-encontrado",
    linkDemo: (lead.linkDemo || "").trim(),
    quandoReuniao: lead.reuniaoData ? ` ${quando(lead.reuniaoData)}` : " no horário que combinamos",
    saudacao: saudacaoAgora(pais),
    vendedorNome: vend.split(" ")[0] || "Kaua",
    termo: tr ? tr.termo : lingua === "pt-PT" ? ajustarPT(termoBR) : termoBR,
    preco: pais.id === "BR" ? brl(valor) : dinheiro(valor, pais),
    parcelas: (() => {
      const p = parcelado(valor);
      return `${p.vezes}x de ${brl(p.parcela)} no cartão (total ${brl(p.total)})`;
    })(),
    dominio,
    ...notaGoogle(lead),
    lingua,
    pais,
    // com espaço nos pontos para o WhatsApp não transformar em link: "clinicasorriso . com . br"
    site_: `${dominio}${pais.tld}`.split(".").join(" . "),
    insta: !!(lead.instagram || "").trim(),
    ref: REF[lead.segmento] ?? "a empresa",
  };
}

/** Bom dia / Good morning... no horário do país do lead. */
function saudacaoAgora(p: Pais) {
  const h = horaNoPais(p);
  const periodo = h < 12 ? 0 : h < 18 ? 1 : 2;
  if (p.lingua === "en") return ["Good morning", "Good afternoon", "Good evening"][periodo];
  if (p.lingua === "es") return ["Buenos días", "Buenas tardes", "Buenas noches"][periodo];
  return ["Bom dia", "Boa tarde", "Boa noite"][periodo];
}

function notaGoogle(lead: Lead) {
  let nota = lead.nota ?? null;
  let avaliacoes = lead.avaliacoes ?? null;
  const m = lead.infoPublica?.match(/Nota (\d[.,]\d)[^0-9]*?(?:com (\d+) avalia)?/i);
  if (m) {
    nota ??= Number(m[1].replace(",", "."));
    if (m[2]) avaliacoes ??= Number(m[2]);
  }
  return { nota, avaliacoes };
}

function quando(dt: string) {
  const d = new Date(dt);
  if (isNaN(d.getTime())) return "no horário que combinamos";
  const dia = d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" });
  const h = d.getHours();
  const m = d.getMinutes();
  return `${dia}, às ${h}h${m ? String(m).padStart(2, "0") : ""}`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const daCidade = (c: CtxZap) => (c.cidade ? ` aqui de ${c.cidade}` : "");

function sobreSite(c: CtxZap) {
  if (c.siteStatus === "nao-encontrado") return "não achei um site de vocês";
  if (c.siteStatus === "desatualizado") return "vi o site de vocês e tive algumas ideias para ele mostrar melhor o trabalho de hoje";
  return "vi o site de vocês e tive algumas ideias";
}

export interface MensagemPronta {
  id: string;
  titulo: string;
  quando: string;
  categoria: CategoriaId;
  texto: (c: CtxZap) => string;
  /** Objeção a que esta mensagem pertence (as objeções são em passos). */
  grupo?: string;
  /** Versões em outros idiomas. Sem versão para Portugal, usa a do Brasil ajustada. */
  trad?: Partial<Record<Exclude<Lingua, "pt">, (c: CtxZap) => string>>;
}

/** Texto da mensagem no idioma do país do lead. */
export function textoMsg(m: MensagemPronta, c: CtxZap): string {
  if (c.lingua === "pt") return m.texto(c);
  const t = m.trad?.[c.lingua];
  if (t) return t(c);
  return c.lingua === "pt-PT" ? ajustarPT(m.texto(c)) : m.texto(c);
}

export interface Etapa {
  id: string;
  nome: string;
  mensagens: MensagemPronta[];
}

export const ETAPAS: Etapa[] = [
  {
    id: "conversa",
    nome: "Conversa até o fechamento",
    mensagens: [
      {
        id: "rot-abordagem",
        titulo: "Oi",
        quando: "Só a saudação. Espere responder.",
        categoria: "whatsapp",
        texto: (c) => `${c.saudacao}, tudo bem?`,
        trad: {
          en: (c) => `${c.saudacao}, how are you?`,
          es: (c) => `${c.saudacao}, ¿qué tal?`,
          "pt-PT": (c) => `${c.saudacao}, tudo bem?`,
        },
      },
      {
        id: "rot-duvida",
        titulo: "Posso tirar uma dúvida?",
        quando: "Depois que responder o oi.",
        categoria: "whatsapp",
        texto: (c) => `Me chamo ${c.vendedorNome}.

Encontrei ${c.ref} ${c.insta ? "pelo Instagram" : "no Google"} e estava acompanhando o trabalho.
Posso tirar uma dúvida?`,
        trad: {
          en: (c) => `My name is ${c.vendedorNome}.

I came across ${c.empresa} on ${c.insta ? "Instagram" : "Google"} and have been following your work.
Can I ask you a quick question?`,
          es: (c) => `Me llamo ${c.vendedorNome}.

Encontré ${c.empresa} ${c.insta ? "en Instagram" : "en Google"} y he estado siguiendo vuestro trabajo.
¿Os puedo hacer una pregunta?`,
          "pt-PT": (c) => `Chamo-me ${c.vendedorNome}.

Encontrei ${c.empresa} ${c.insta ? "no Instagram" : "no Google"} e tenho acompanhado o vosso trabalho.
Posso tirar uma dúvida?`,
        },
      },
      {
        id: "rot-apresentacao",
        titulo: "A dúvida",
        quando: "Depois que disser que pode.",
        categoria: "whatsapp",
        texto: (c) => `Obrigado pelo retorno! Estive olhando ${c.insta ? "o perfil no Instagram" : "o perfil de vocês no Google"}, muito bom o trabalho.

A dúvida é porque notei que ${c.siteStatus === "nao-encontrado" ? "ainda não têm uma página estruturada" : "o site ainda não está estruturado"} pra quem está buscando ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""} no Google.

É proposital ou ainda não pararam para analisar essa questão?`,
        trad: {
          en: (c) => `Thanks for getting back to me! I was looking at your ${c.insta ? "Instagram profile" : "Google profile"}, really good work.

The reason I ask is that I noticed ${c.siteStatus === "nao-encontrado" ? "you don't have a proper website yet" : "your website isn't really set up"} for people searching for a ${c.termo}${c.cidade ? ` in ${c.cidade}` : ""} on Google.

Is that on purpose, or just something you haven't had time to look into?`,
          es: (c) => `¡Gracias por responder! Estuve mirando ${c.insta ? "vuestro perfil de Instagram" : "vuestro perfil de Google"}, muy buen trabajo.

La pregunta es porque noté que ${c.siteStatus === "nao-encontrado" ? "todavía no tenéis una página web preparada" : "vuestra web aún no está preparada"} para quien busca ${c.termo}${c.cidade ? ` en ${c.cidade}` : ""} en Google.

¿Es a propósito o todavía no habéis tenido tiempo de verlo?`,
          "pt-PT": (c) => `Obrigado pela resposta! Estive a ver ${c.insta ? "o vosso perfil no Instagram" : "o vosso perfil no Google"}, muito bom trabalho.

A dúvida é porque reparei que ${c.siteStatus === "nao-encontrado" ? "ainda não têm uma página estruturada" : "o site ainda não está estruturado"} para quem procura ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""} no Google.

É propositado ou ainda não tiveram tempo de analisar essa questão?`,
        },
      },
      {
        id: "rot-permissao",
        titulo: "Mostrar a ideia",
        quando: "Depois que responderem a dúvida.",
        categoria: "whatsapp",
        texto: (c) => `Entendi! Justamente essa é a ideia.

A gente montou uma ideia de como poderia ficar o site de vocês, pra quem procura ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""} encontrar vocês no Google e chamar direto no WhatsApp.

Posso mostrar pra vocês?`,
        trad: {
          en: (c) => `Got it! That's exactly the idea.

We put together an idea of what your website could look like, so people searching for a ${c.termo}${c.cidade ? ` in ${c.cidade}` : ""} find you on Google and message you on WhatsApp.

Can I show you?`,
          es: (c) => `¡Entiendo! Justamente esa es la idea.

Preparamos una idea de cómo podría quedar vuestra web, para que quien busca ${c.termo}${c.cidade ? ` en ${c.cidade}` : ""} os encuentre en Google y os escriba por WhatsApp.

¿Os la puedo enseñar?`,
          "pt-PT": (c) => `Percebo! É precisamente essa a ideia.

Preparámos uma ideia de como poderia ficar o vosso site, para quem procura ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""} vos encontrar no Google e falar convosco pelo WhatsApp.

Posso mostrar-vos?`,
        },
      },
      {
        id: "rot-modelo",
        titulo: "Enviar o modelo",
        quando: "Cole o link do site de demonstração na ficha do lead.",
        categoria: "site-demonstrativo",
        texto: (c) => `Esse é o modelo de como ficaria:

${c.linkDemo || "[link do modelo]"}`,
        trad: {
          en: (c) => `Here's a sample of how it could look:

${c.linkDemo || "[sample link]"}`,
          es: (c) => `Este es el modelo de cómo quedaría:

${c.linkDemo || "[enlace del modelo]"}`,
          "pt-PT": (c) => `Este é o modelo de como ficaria:

${c.linkDemo || "[link do modelo]"}`,
        },
      },
      {
        id: "rot-explica",
        titulo: "O que está incluído",
        quando: "Depois que virem o modelo.",
        categoria: "proposta",
        texto: (c) => `O site já vem com:
• Serviços, fotos, avaliações e localização
• Botão direto pro WhatsApp de vocês
• Domínio próprio (${c.site_})
• Hospedagem

Fica pronto e no ar em até 4 dias úteis.`,
        trad: {
          en: (c) => `The website comes with:
• Services, photos, reviews and location
• A button straight to your WhatsApp
• Your own domain (${c.site_})
• Hosting

It's ready and live within 4 business days.`,
          es: (c) => `La web incluye:
• Servicios, fotos, reseñas y ubicación
• Botón directo a vuestro WhatsApp
• Dominio propio (${c.site_})
• Alojamiento

Queda lista y publicada en un máximo de 4 días hábiles.`,
          "pt-PT": (c) => `O site já inclui:
• Serviços, fotos, avaliações e localização
• Botão direto para o vosso WhatsApp
• Domínio próprio (${c.site_})
• Alojamento

Fica pronto e online em até 4 dias úteis.`,
        },
      },
      {
        id: "rot-valor",
        titulo: "Passar o valor",
        quando: "Se perguntarem o valor.",
        categoria: "fechamento",
        texto: (c) => `Pra vocês, consigo deixar tudo pronto por ${c.preco} no Pix ou ${c.parcelas}.

Sem mensalidade, só o domínio: R$ 40 por ano.

Se gostarem, já damos andamento.`,
        trad: {
          en: (c) => `To get everything ready, the investment is ${c.preco}, one-time (50% to start, 50% when it's live).

Hosting is included and there's no monthly fee.

If you like it, we can get started right away.`,
          es: (c) => `Para dejarlo todo listo, la inversión es de ${c.preco}, en un único pago (50% al empezar y 50% al publicar).

El alojamiento va incluido y no hay cuota mensual.

Si os gusta, podemos empezar el proyecto ya.`,
          "pt-PT": (c) => `Para deixar tudo pronto, o investimento é de ${c.preco}, num único pagamento (50% para começar e 50% quando estiver online).

O alojamento já vai incluído e não há mensalidade.

Se gostarem, podemos avançar e começar o projeto.`,
        },
      },
      {
        id: "fechamento",
        titulo: "Fechar",
        quando: "Quando aceitarem.",
        categoria: "fechamento",
        texto: () => `Perfeito! Para darmos início ao projeto, me mandem:
• Logo e fotos (se quiserem mandar)
• Nome do responsável
• CPF ou CNPJ
• E-mail (pessoal ou da empresa)
• Telefone`,
        trad: {
          en: () => `Great! To get the project started, please send me:
• Your logo and photos (if you'd like)
• Name of the person responsible
• Business registration number
• Email
• Phone number`,
          es: () => `¡Perfecto! Para empezar el proyecto, mandadme:
• Logo y fotos (si queréis)
• Nombre del responsable
• NIF/CIF
• Email (personal o de la empresa)
• Teléfono`,
          "pt-PT": () => `Perfeito! Para darmos início ao projeto, enviem-me:
• Logótipo e fotos (se quiserem)
• Nome do responsável
• NIF
• Email (pessoal ou da empresa)
• Telefone`,
        },
      },
      {
        id: "primeira-direta",
        titulo: "Direto ao ponto",
        quando: "",
        categoria: "whatsapp",
        texto: (c) => `${c.oi} ${c.euSou}.

Pesquisei ${c.empresa} no Google e ${sobreSite(c)}. Eu faço sites para ${c.seg.plural}${daCidade(c)}.

Posso mostrar para vocês uma ideia rápida de como ficaria?`,
        trad: {
          en: (c) => `${c.oi} ${c.euSou}.

I looked up ${c.empresa} on Google and ${c.siteStatus === "nao-encontrado" ? "couldn't find a website for you" : "saw your website and had a few ideas for it"}. I build websites for ${c.seg.plural}.

Can I show you a quick idea of what yours could look like?`,
          es: (c) => `${c.oi} ${c.euSou}.

Busqué ${c.empresa} en Google y ${c.siteStatus === "nao-encontrado" ? "no encontré vuestra web" : "vi vuestra web y se me ocurrieron algunas ideas"}. Hago páginas web para ${c.seg.plural}.

¿Te puedo enseñar una idea rápida de cómo quedaría la vuestra?`,
          "pt-PT": (c) => `${c.oi} ${c.euSou}.

Pesquisei ${c.empresa} no Google e ${c.siteStatus === "nao-encontrado" ? "não encontrei um site vosso" : "vi o vosso site e tive algumas ideias"}. Faço sites para ${c.seg.plural}.

Posso mostrar-lhe uma ideia rápida de como ficaria o vosso?`,
        }
      },
    ],
  },
  {
    id: "resposta",
    nome: "Quando pedir detalhes",
    mensagens: [
      {
        id: "resposta-explicar",
        titulo: "Respondeu \"pode mandar\"",
        quando: "Explica a ideia em poucas linhas.",
        categoria: "site-demonstrativo",
        texto: (c) => `Perfeito${c.vc}. Te explico rapidinho:

A ideia é ${c.umServico}: ${c.servicoResumo}. Para ${c.seg.plural}, ${c.seg.argumentos[0]}.

Ele mostraria ${c.seg.oQueMostrar}.

${
  c.linkDemo
    ? `Montei um modelo para você ver como ficaria: ${c.linkDemo}`
    : "Se quiser, eu monto um modelo com a cara de vocês para você ver antes de decidir qualquer coisa. Pode ser?"
}`,
      },
      {
        id: "resposta-preco",
        titulo: "Perguntou o preço logo de cara",
        quando: "Entende a necessidade antes de passar valor.",
        categoria: "negociacao",
        texto: (c) => `Te passo sim${c.vc}. O valor muda conforme o que vocês precisam, então para te mandar certinho me responde duas coisas:

1. Hoje os ${c.seg.clientes} chegam mais por indicação, Instagram ou Google?
2. Vocês querem só apresentar o trabalho ou também receber pedidos e agendamentos pelo site?

Com isso já te mando a proposta com o valor.`,
      },
      {
        id: "resposta-como-funciona",
        titulo: "Perguntou como funciona",
        quando: "Explica o passo a passo do projeto.",
        categoria: "proposta",
        texto: (c) => `Funciona assim${c.vc}:

1. Vocês me mandam logo, fotos e as informações de vocês.
2. Eu monto o site e te mostro a primeira versão.
3. Vocês pedem os ajustes que quiserem.
4. Coloco no ar com o endereço de vocês e te mostro como acompanhar os contatos.

Tudo é feito por aqui mesmo, pelo WhatsApp. Quer que eu te mande a proposta?`,
      },
    ],
  },
  {
    id: "demo",
    nome: "Site demonstrativo",
    mensagens: [
      {
        id: "demo-envio",
        titulo: "Enviar o modelo",
        quando: "Cadastre o link do modelo no lead para ele entrar aqui.",
        categoria: "site-demonstrativo",
        texto: (c) =>
          c.linkDemo
            ? `${c.oi} Como combinado, montei um modelo de como poderia ficar o site de ${c.empresa}:

${c.linkDemo}

Abre no celular, que é como a maioria dos ${c.seg.clientes} vai ver. Usei alguns textos e fotos de exemplo; na versão final entram os de vocês.

O que achou?`
            : `${c.oi} Posso montar um modelo de site para ${c.empresa}, com a cara de vocês, para você ver como ficaria antes de decidir qualquer coisa. Sem compromisso. Topa?`,
      },
      {
        id: "demo-cobrar",
        titulo: "Depois de enviar o modelo",
        quando: "Um ou dois dias depois do envio, se não respondeu.",
        categoria: "follow-up",
        texto: (c) => `${c.oi} Conseguiu abrir o modelo do site? Se quiser mudar cor, foto ou algum texto, me fala que eu ajusto para você ver de novo.`,
      },
    ],
  },
  {
    id: "followup",
    nome: "Follow-up",
    mensagens: [
      {
        id: "follow-2dias",
        titulo: "2 dias sem resposta",
        quando: "",
        categoria: "follow-up",
        texto: () => `Conseguiram dar uma olhada? Fiquei curioso pra saber o que acharam.`,
        trad: {
          en: () => `Did you get a chance to take a look? I'm curious to hear what you think.`,
          es: () => `¿Pudisteis echarle un vistazo? Tengo curiosidad por saber qué os pareció.`,
          "pt-PT": () => `Conseguiram dar uma vista de olhos? Fiquei curioso para saber o que acharam.`,
        },
      },
      {
        id: "follow-semana",
        titulo: "1 semana sem resposta",
        quando: "",
        categoria: "follow-up",
        texto: (c) => `Uma pergunta rápida: hoje, quando alguém procura ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""} no Google, vocês aparecem?`,
        trad: {
          en: (c) => `Quick question: right now, when someone searches for a ${c.termo}${c.cidade ? ` in ${c.cidade}` : ""} on Google, do you show up?`,
          es: (c) => `Una pregunta rápida: hoy, cuando alguien busca ${c.termo}${c.cidade ? ` en ${c.cidade}` : ""} en Google, ¿aparecéis?`,
          "pt-PT": (c) => `Uma pergunta rápida: hoje, quando alguém procura ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""} no Google, vocês aparecem?`,
        },
      },
      {
        id: "follow-valor",
        titulo: "Sumiu depois do valor",
        quando: "",
        categoria: "follow-up",
        texto: () => `Sobre o valor que passei: ficou dentro do que vocês imaginavam?`,
        trad: {
          en: () => `About the price I sent: was it in line with what you had in mind?`,
          es: () => `Sobre el precio que os pasé: ¿está dentro de lo que imaginabais?`,
          "pt-PT": () => `Sobre o valor que enviei: ficou dentro do que imaginavam?`,
        },
      },
      {
        id: "follow-ultima",
        titulo: "Última tentativa",
        quando: "",
        categoria: "follow-up",
        texto: () => `Vou parar por aqui pra não incomodar. Só me contem uma coisa: foi o momento ou o site não faz sentido pra vocês agora?`,
        trad: {
          en: () => `I'll stop here so I don't bother you. Just tell me one thing: is it the timing, or does a website not make sense for you right now?`,
          es: () => `Lo dejo aquí para no molestar. Solo decidme una cosa: ¿es el momento o la web no tiene sentido para vosotros ahora?`,
          "pt-PT": () => `Fico por aqui para não incomodar. Só me digam uma coisa: foi o momento ou o site não faz sentido para vocês agora?`,
        },
      },
    ],
  },
  {
    id: "proposta",
    nome: "Proposta e fechamento",
    mensagens: [
      {
        id: "reuniao-convite",
        titulo: "Chamar para uma conversa",
        quando: "Quando a pessoa mostrou interesse e você quer marcar uma reunião.",
        categoria: "fechamento",
        texto: (c) => `${c.oi} Para eu te mostrar direitinho como ficaria o site de ${c.empresa} e entender o que vocês precisam, podemos conversar 15 minutos?

Pode ser por chamada de vídeo ou aí pessoalmente. Qual dia e horário ficam melhores para você?`,
      },
      {
        id: "reuniao-confirmar",
        titulo: "Confirmar a reunião",
        quando: "No dia anterior ou no dia da reunião.",
        categoria: "fechamento",
        texto: (c) => `${c.oi} Passando para confirmar nossa conversa${c.quandoReuniao}. Vou te mostrar a ideia do site de ${c.empresa} e tirar suas dúvidas.

Continua bom para você?`,
      },
      {
        id: "proposta-envio",
        titulo: "Enviar a proposta",
        quando: "Anexe o PDF da proposta junto.",
        categoria: "proposta",
        texto: (c) => `${c.oi} Segue a proposta do ${c.servico} para ${c.empresa}. Coloquei o que está incluso, o prazo e as formas de pagamento.

Dá uma lida com calma e me fala o que achou. Se preferir, te explico por áudio.`,
      },
      {
        id: "proposta-cobrar",
        titulo: "Depois da proposta",
        quando: "Dois ou três dias depois de enviar.",
        categoria: "follow-up",
        texto: (c) => `${c.oi} Conseguiu ver a proposta? Ficou alguma dúvida sobre o que está incluso ou sobre o pagamento?`,
      },
    ],
  },
  {
    id: "objecoes",
    nome: "Respostas para objeções",
    mensagens: [
      // Não tenho interesse
      { id: "obj-interesse", grupo: "Não tenho interesse", titulo: "Entender", quando: "", categoria: "objecoes",
        texto: () => `Agradeço a sinceridade! Só pra entender: vocês já estão bem atendidos na parte de marketing, ou não é prioridade no momento?` },
      { id: "obj-interesse-2", grupo: "Não tenho interesse", titulo: "Encerrar leve", quando: "", categoria: "objecoes",
        texto: () => `Entendi, faz sentido. Não vou insistir.

Se em algum momento quiserem aparecer mais no Google, é só me chamar por aqui.` },

      // Já tenho site
      { id: "obj-site", grupo: "Já tenho site", titulo: "Perguntar", quando: "", categoria: "objecoes",
        texto: () => `Ah, que bom! E ele tem trazido cliente novo pra vocês, ou fica mais como cartão de visita?` },
      { id: "obj-site-2", grupo: "Já tenho site", titulo: "Mostrar a solução", quando: "", categoria: "objecoes",
        texto: (c) => `Isso é bem comum. Geralmente falta ele aparecer pra quem procura ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""} no Google.

Posso dar uma olhada e mandar 3 pontos que eu ajustaria?` },

      // Já tive site e não deu resultado
      { id: "obj-sem-retorno-1", grupo: "Já tive site e não deu resultado", titulo: "Perguntar", quando: "", categoria: "objecoes",
        texto: (c) => `Entendo${c.vc}. Mas por curiosidade, quando você investiu no site, existia alguma estratégia para atrair clientes até ele ou foi feita apenas a criação da página?` },
      { id: "obj-sem-retorno-2", grupo: "Já tive site e não deu resultado", titulo: "Diagnosticar", quando: "", categoria: "objecoes",
        texto: () => `Pergunto isso porque existem dois problemas bem diferentes: ter um site que ninguém encontra e ter um site que recebe visitantes, mas não consegue convertê-los em clientes.

Antes de te recomendar um novo investimento, gostaria de entender o que deu errado no anterior. Afinal, não faz sentido você pagar duas vezes pelo mesmo problema.` },
      { id: "obj-sem-retorno-3", grupo: "Já tive site e não deu resultado", titulo: "Mostrar a solução", quando: "", categoria: "objecoes",
        texto: (c) => `Então faltou o que fica por trás: SEO pra quem busca ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""}, o perfil do Google ligado ao site e acompanhar quem entra.

É isso que a gente deixa pronto. Posso mostrar como ficaria pra vocês?` },

      // Está caro
      { id: "obj-caro", grupo: "Está muito caro", titulo: "Entender", quando: "", categoria: "negociacao",
        texto: () => `Entendo. Caro pelo valor em si ou pelo momento de vocês agora?` },
      { id: "obj-caro-2", grupo: "Está muito caro", titulo: "Facilitar", quando: "", categoria: "negociacao",
        texto: (c) => `Se for o momento, dá pra fazer ${c.parcelas}.

E sem mensalidade: depois é só o domínio, R$ 40 por ano.` },

      // Vou pensar
      { id: "obj-pensar", grupo: "Vou pensar", titulo: "Perguntar", quando: "", categoria: "objecoes",
        texto: () => `Claro, sem pressa! Ficou alguma dúvida sobre o site ou é mais sobre o valor?` },
      { id: "obj-pensar-2", grupo: "Vou pensar", titulo: "Combinar retorno", quando: "", categoria: "objecoes",
        texto: () => `Combinado. Posso chamar vocês daqui a uns dias pra saber o que decidiram?` },

      // Vou ver com alguém
      { id: "obj-socio", grupo: "Vou ver com alguém", titulo: "Ajudar a decidir", quando: "", categoria: "objecoes",
        texto: () => `Faz sentido decidir junto! Querem que eu mande um resumo curto com o modelo e o valor pra mostrar?` },
      { id: "obj-socio-2", grupo: "Vou ver com alguém", titulo: "Se oferecer", quando: "", categoria: "objecoes",
        texto: () => `Fico no aguardo. Se surgir alguma dúvida, posso explicar direto pra pessoa também.` },

      // Já divulgo pelo Instagram
      { id: "obj-instagram", grupo: "Já divulgo pelo Instagram", titulo: "Perguntar", quando: "", categoria: "objecoes",
        texto: (c) => `O Instagram é ótimo pra quem já segue vocês. E quem pesquisa ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""} no Google, consegue chegar até vocês?` },
      { id: "obj-instagram-2", grupo: "Já divulgo pelo Instagram", titulo: "Mostrar a solução", quando: "", categoria: "objecoes",
        texto: () => `O site pega justamente quem ainda não conhece vocês e leva pro WhatsApp e pro Instagram. Um completa o outro.` },

      // Não usamos site / só Instagram
      { id: "obj-nao-preciso", grupo: "Não usamos site, só Instagram", titulo: "Perguntar", quando: "", categoria: "objecoes",
        texto: () => `Entendo. Por curiosidade: quando alguém recebe a indicação de vocês e procura no Google, o que aparece?` },
      { id: "obj-nao-preciso-2", grupo: "Não usamos site, só Instagram", titulo: "Mostrar a solução", quando: "", categoria: "objecoes",
        texto: () => `É aí que muita gente acaba indo no concorrente que aparece primeiro.

O site resolve isso e manda a pessoa direto pro Instagram e WhatsApp de vocês.` },

      // Já tenho alguém que cuida disso
      { id: "obj-alguem", grupo: "Já tenho alguém que cuida disso", titulo: "Perguntar", quando: "", categoria: "objecoes",
        texto: () => `Que bom! Essa pessoa cuida do site também ou mais das redes sociais?` },
      { id: "obj-alguem-2", grupo: "Já tenho alguém que cuida disso", titulo: "Somar", quando: "", categoria: "objecoes",
        texto: () => `Se for só das redes, o site soma com o trabalho dela: quem acha vocês no Google cai direto no WhatsApp.` },

      // Sem dinheiro agora
      { id: "obj-dinheiro", grupo: "Não tenho dinheiro agora", titulo: "Respeitar", quando: "", categoria: "objecoes",
        texto: () => `Entendo, obrigado pela sinceridade. Qual mês seria melhor pra eu chamar vocês de novo?` },

      // Me chama outro dia
      { id: "obj-outro-dia", grupo: "Me chama outro dia", titulo: "Marcar", quando: "", categoria: "objecoes",
        texto: () => `Combinado! Qual dia fica melhor? Eu chamo nesse dia.` },
    ],
  },
  {
    id: "depois",
    nome: "Recuperação e pós-venda",
    mensagens: [
      {
        id: "recuperacao",
        titulo: "Reabrir conversa antiga",
        quando: "Para quem esfriou ou disse \"agora não\" há algumas semanas.",
        categoria: "recuperacao",
        texto: (c) => `${c.oi} ${c.euSou}. A gente conversou um tempo atrás sobre ${c.umServico} para ${c.empresa}.

Lembrei de vocês e resolvi chamar de novo. Como estão as coisas por aí? Ainda faz sentido conversar sobre isso?`,
      },
      {
        id: "pos-entrega",
        titulo: "Site no ar",
        quando: "No dia da entrega.",
        categoria: "pos-venda",
        texto: (c) => `${c.oi} O site de ${c.empresa} está no ar${c.site ? `: ${c.site}` : ""}.

Dá uma olhada no celular e me fala se quer ajustar alguma coisa.`,
      },
      {
        id: "pos-30dias",
        titulo: "30 dias depois",
        quando: "Acompanhamento.",
        categoria: "pos-venda",
        texto: (c) => `${c.oi} Faz um mês que o site está no ar. Algum ${c.seg.cliente} comentou que encontrou vocês por lá? Quer mudar ou acrescentar alguma coisa?`,
      },
      {
        id: "pos-indicacao",
        titulo: "Depoimento e indicação",
        quando: "Quando o cliente estiver satisfeito.",
        categoria: "pos-venda",
        texto: (c) => `${c.nome ? `${c.nome}, q` : "Q"}ue bom que você gostou do site. Posso te pedir dois favores?

1. Um depoimento curto, pode ser um áudio ou duas linhas de texto.
2. Se conhecer alguém que precise de site, me indica. Atendo com o mesmo cuidado.

Obrigado pela confiança.`,
      },
    ],
  },
];

/** Normaliza para o formato do wa.me (só dígitos, com 55). Retorna "" se não der. */
export function telefoneWhatsApp(tel: string): string {
  let d = (tel || "").replace(/\D/g, "");
  if (!d) return "";
  // Número internacional (+1, +44, +351...): já vem com o código do país.
  if (/^\s*(\+|00)/.test(tel || "")) {
    d = d.replace(/^00/, "");
    return d.length >= 8 && d.length <= 15 ? d : "";
  }
  d = d.replace(/^0+/, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  if (d.length < 12 || d.length > 13) return "";
  return d;
}

export function linkWhatsApp(tel: string, texto: string): string {
  const num = telefoneWhatsApp(tel);
  const t = encodeURIComponent(texto);
  return num ? `https://wa.me/${num}?text=${t}` : `https://wa.me/?text=${t}`;
}
