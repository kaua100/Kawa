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
  site_: string; // "www.clinicasorriso.com.br" / "www.clinicasorriso.com"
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
    site_: `www.${dominio}${pais.tld}`,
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
        titulo: "Pedir para mostrar",
        quando: "",
        categoria: "whatsapp",
        texto: (c) => `Tenho uma ideia que pode ajudar ${c.empresa} a aparecer melhor no Google e receber mais clientes direto no WhatsApp.

Posso mostrar para vocês como funciona?`,
        trad: {
          en: (c) => `I have an idea that could help ${c.empresa} show up better on Google and get more customers messaging you directly on WhatsApp.

Can I show you how it works?`,
          es: (c) => `Tengo una idea que puede ayudar a ${c.empresa} a aparecer mejor en Google y recibir más clientes directamente por WhatsApp.

¿Os puedo enseñar cómo funciona?`,
          "pt-PT": (c) => `Tenho uma ideia que pode ajudar ${c.empresa} a aparecer melhor no Google e a receber mais clientes diretamente no WhatsApp.

Posso mostrar-vos como funciona?`,
        }
      },
      {
        id: "rot-modelo",
        titulo: "Enviar o modelo",
        quando: "",
        categoria: "site-demonstrativo",
        texto: (c) =>
          c.linkDemo
            ? `Perfeito! Montei um modelo de como ficaria o site de ${c.empresa}:

${c.linkDemo}

Abram no celular e deem uma olhada com calma. Depois me digam o que acharam?`
            : `Perfeito! Vou montar um modelo de como ficaria o site de ${c.empresa}, com a cara de vocês, e mando ainda hoje. Pode ser?`,
        trad: {
          en: (c) =>
            c.linkDemo
              ? `Perfect! I put together a sample of what the ${c.empresa} website could look like:

${c.linkDemo}

Open it on your phone and take your time. Let me know what you think?`
              : `Perfect! I'll put together a sample of what the ${c.empresa} website could look like, in your style, and send it over today. Sound good?`,
          es: (c) =>
            c.linkDemo
              ? `¡Perfecto! He preparado un modelo de cómo quedaría la web de ${c.empresa}:

${c.linkDemo}

Abridlo en el móvil y miradlo con calma. ¿Luego me decís qué os parece?`
              : `¡Perfecto! Voy a preparar un modelo de cómo quedaría la web de ${c.empresa}, con vuestro estilo, y os lo mando hoy mismo. ¿Os parece?`,
          "pt-PT": (c) =>
            c.linkDemo
              ? `Perfeito! Preparei um modelo de como ficaria o site de ${c.empresa}:

${c.linkDemo}

Abra no telemóvel e veja com calma. Depois diz-me o que achou?`
              : `Perfeito! Vou preparar um modelo de como ficaria o site de ${c.empresa}, com a vossa cara, e envio ainda hoje. Pode ser?`,
        }
      },
      {
        id: "rot-explica",
        titulo: "Explicar o site",
        quando: "",
        categoria: "proposta",
        texto: (c) => `Funciona assim: o site mostra ${c.seg.oQueMostrar}, e tem um botão que leva o cliente direto para o WhatsApp de vocês.

Ele fica cadastrado no Google, então quando alguém procurar ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""}, ${c.empresa} aparece com mais destaque, na frente de quem não tem site. Hoje os concorrentes que já estão bem posicionados no Google acabam recebendo esses clientes.

Na prática: mais gente encontra vocês, confia mais e chama para fechar.`,
        trad: {
          en: (c) => `Here's how it works: the website shows ${c.seg.oQueMostrar}, with a button that takes customers straight to your WhatsApp.

It's set up on Google, so when someone searches for a ${c.termo}${c.cidade ? ` in ${c.cidade}` : ""}, ${c.empresa} stands out ahead of businesses without a website. Right now, the competitors who already rank well on Google are the ones getting those customers.

In short: more people find you, trust you more and reach out to book.`,
          es: (c) => `Funciona así: la web muestra ${c.seg.oQueMostrar}, y tiene un botón que lleva al cliente directamente a vuestro WhatsApp.

Queda registrada en Google, así que cuando alguien busque ${c.termo}${c.cidade ? ` en ${c.cidade}` : ""}, ${c.empresa} aparece con más protagonismo, por delante de quien no tiene web. Hoy los competidores que ya están bien posicionados en Google se quedan con esos clientes.

En la práctica: más gente os encuentra, confía más y os escribe para contratar.`,
          "pt-PT": (c) => `Funciona assim: o site mostra ${c.seg.oQueMostrar}, e tem um botão que leva o cliente diretamente para o vosso WhatsApp.

Fica registado no Google, por isso quando alguém procurar ${c.termo}${c.cidade ? ` em ${c.cidade}` : ""}, ${c.empresa} aparece com mais destaque, à frente de quem não tem site. Hoje os concorrentes que já estão bem posicionados no Google acabam por ficar com esses clientes.

Na prática: mais gente vos encontra, confia mais e contacta-vos para avançar.`,
        }
      },
      {
        id: "rot-valor",
        titulo: "Passar o valor",
        quando: "",
        categoria: "fechamento",
        texto: (c) => `Para deixar tudo pronto, o investimento fica:
• ${c.preco} à vista no Pix
• ou ${c.parcelas}

Já inclui:
• Site completo, funcionando no celular e no computador
• Domínio próprio (${c.site_})
• Hospedagem
• Ajustes até ficar do jeito de vocês

Sem mensalidade. Depois, só R$ 40 por ano para renovar o domínio.

Fica pronto em até 7 dias. Posso dar andamento?`,
        trad: {
          en: (c) => `To get everything ready, the investment is ${c.preco}, one-time.
You pay 50% to start and 50% when the site is live.

It includes:
• A complete website that works on phones and computers
• Your own domain (${c.site_})
• Hosting for the first year
• Adjustments until it's exactly how you want it

It's ready within 7 days. Shall we go ahead?`,
          es: (c) => `Para dejarlo todo listo, la inversión es de ${c.preco}, en un único pago.
Se paga el 50% al empezar y el 50% cuando la web esté publicada.

Incluye:
• Web completa, adaptada al móvil y al ordenador
• Dominio propio (${c.site_})
• Alojamiento del primer año
• Ajustes hasta que quede como queréis

Está lista en un máximo de 7 días. ¿Avanzamos?`,
          "pt-PT": (c) => `Para deixar tudo pronto, o investimento é de ${c.preco}, num único pagamento.
Paga 50% para começar e 50% quando o site estiver online.

Inclui:
• Site completo, a funcionar no telemóvel e no computador
• Domínio próprio (${c.site_})
• Alojamento do primeiro ano
• Ajustes até ficar à vossa medida

Fica pronto em até 7 dias. Posso avançar?`,
        }
      },
      {
        id: "fechamento",
        titulo: "Fechar",
        quando: "",
        categoria: "fechamento",
        texto: (c) => `Fechado! Então já podemos começar o projeto de ${c.empresa}.

Para deixar o site com a cara de vocês, me mandem:
1. Logo e fotos
2. As informações que vão no site (${c.seg.oQueMostrar})
3. O comprovante da entrada

Com isso eu já registro o ${c.site_} e coloco o site de vocês no ar.`,
        trad: {
          en: (c) => `Great${c.vc}! Then we can get started on the ${c.empresa} project.

To make the site feel like yours, please send me:
1. Your logo and photos
2. The information for the site (${c.seg.oQueMostrar})
3. Proof of the first payment

With that, I'll register ${c.site_} and get your site live.`,
          es: (c) => `¡Perfecto${c.vc}! Entonces ya podemos empezar el proyecto de ${c.empresa}.

Para que la web tenga vuestro estilo, envíame:
1. El logo y fotos
2. La información que irá en la web (${c.seg.oQueMostrar})
3. El justificante del primer pago

Con eso registro ${c.site_} y publico vuestra web.`,
          "pt-PT": (c) => `Combinado${c.vc}! Então já podemos começar o projeto de ${c.empresa}.

Para o site ficar com a vossa cara, envie-me:
1. Logótipo e fotografias
2. As informações que vão no site (${c.seg.oQueMostrar})
3. O comprovativo do primeiro pagamento

Com isso registo o ${c.site_} e coloco o vosso site online.`,
        }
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
        quando: "Lembrete leve.",
        categoria: "follow-up",
        texto: (c) => `${c.oi} Conseguiu ver o que te mandei? Se ficou alguma dúvida, me fala que te explico rapidinho.`,
        trad: {
          en: (c) => `${c.oi} Did you get a chance to look at what I sent? If you have any questions, just let me know and I'll explain quickly.`,
          es: (c) => `${c.oi} ¿Pudiste ver lo que te envié? Si tienes alguna duda, dímelo y te lo explico rápido.`,
          "pt-PT": (c) => `${c.oi} Conseguiu ver o que lhe enviei? Se ficou alguma dúvida, diga-me que explico rapidamente.`,
        }
      },
      {
        id: "follow-semana",
        titulo: "1 semana sem resposta",
        quando: "Oferece um jeito mais fácil de conversar.",
        categoria: "follow-up",
        texto: (c) => `${c.oi} Passando aqui de novo sobre o site de ${c.empresa}. Sei que a rotina é corrida.

Prefere que eu te mande um áudio de um minuto explicando, ou que eu te chame outro dia?`,
        trad: {
          en: (c) => `${c.oi} Just following up about the ${c.empresa} website. I know things get busy.

Would you prefer a one-minute voice note explaining it, or should I check back another day?`,
          es: (c) => `${c.oi} Te escribo otra vez por la web de ${c.empresa}. Sé que el día a día va a tope.

¿Prefieres que te mande un audio de un minuto explicándolo, o te escribo otro día?`,
          "pt-PT": (c) => `${c.oi} Volto a falar consigo sobre o site de ${c.empresa}. Sei que a rotina é corrida.

Prefere que lhe envie um áudio de um minuto a explicar, ou que fale consigo noutro dia?`,
        }
      },
      {
        id: "follow-ultima",
        titulo: "Última tentativa",
        quando: "Encerra com educação. Muita gente responde nessa.",
        categoria: "follow-up",
        texto: (c) => `${c.oi} Vou parar de te chamar sobre isso para não incomodar.

Se em algum momento fizer sentido ter ${c.umServico} para ${c.empresa}, é só me mandar mensagem aqui. Abraço.`,
        trad: {
          en: (c) => `${c.oi} I'll stop messaging you about this so I don't bother you.

If a website for ${c.empresa} ever makes sense, just message me here. All the best.`,
          es: (c) => `${c.oi} Voy a dejar de escribirte sobre esto para no molestar.

Si en algún momento os interesa tener una web para ${c.empresa}, escríbeme por aquí. Un saludo.`,
          "pt-PT": (c) => `${c.oi} Vou deixar de lhe enviar mensagens sobre isto para não incomodar.

Se em algum momento fizer sentido ter um site para ${c.empresa}, é só enviar-me mensagem aqui. Cumprimentos.`,
        }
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
      {
        id: "obj-site",
        titulo: "\"Já tenho site\"",
        quando: "",
        categoria: "objecoes",
        texto: (c) => `Que bom${c.vc}. Ele tem trazido contato novo para vocês? Se quiser, dou uma olhada e te mando três sugestões de melhoria, sem compromisso.`,
      },
      {
        id: "obj-interesse",
        titulo: "\"Não tenho interesse\"",
        quando: "",
        categoria: "objecoes",
        texto: (c) => `Tudo bem${c.vc}, obrigado por responder. Vou deixar meu contato salvo aqui. Se um dia precisar, é só chamar.`,
      },
      {
        id: "obj-caro",
        titulo: "\"Está muito caro\"",
        quando: "",
        categoria: "negociacao",
        texto: (c) => `Entendo${c.vc}. Dá para começar com uma versão mais simples e completar depois, ou dividir o pagamento. Quer que eu te mande essas duas opções?`,
      },
      {
        id: "obj-pensar",
        titulo: "\"Vou pensar\"",
        quando: "",
        categoria: "objecoes",
        texto: (c) => `Claro${c.vc}, pensa com calma. Ficou alguma dúvida que eu possa responder agora? Se não, te chamo na semana que vem, pode ser?`,
      },
      {
        id: "obj-alguem",
        titulo: "\"Já tenho alguém que cuida disso\"",
        quando: "",
        categoria: "objecoes",
        texto: () => `Que bom que vocês têm alguém cuidando disso. Essa pessoa faz o site também ou cuida mais das redes sociais? Se for só das redes, o site pode somar com o trabalho dela.`,
      },
      {
        id: "obj-dinheiro",
        titulo: "\"Não tenho dinheiro agora\"",
        quando: "",
        categoria: "objecoes",
        texto: (c) => `Entendo${c.vc}, obrigado pela sinceridade. Qual mês seria melhor para eu te chamar de novo?`,
      },
      {
        id: "obj-outro-dia",
        titulo: "\"Me chama outro dia\"",
        quando: "Registre a data no histórico do lead.",
        categoria: "objecoes",
        texto: () => `Combinado. Qual dia fica melhor para você? Eu te chamo nesse dia.`,
      },
      {
        id: "obj-socio",
        titulo: "\"Preciso falar com meu sócio\"",
        quando: "",
        categoria: "objecoes",
        texto: () => `Faz sentido decidir juntos. Quer que eu te mande um resumo curto com o que está incluso e o valor, para você mostrar para ele?`,
      },
      {
        id: "obj-instagram",
        titulo: "\"Já divulgo pelo Instagram\"",
        quando: "",
        categoria: "objecoes",
        texto: (c) => `O Instagram ajuda bastante com quem já segue vocês. O site aparece para quem pesquisa no Google e ainda não conhece ${c.empresa}.

Os dois funcionam juntos: quem acha vocês no Google acaba seguindo no Instagram também.`,
      },
      {
        id: "obj-nao-preciso",
        titulo: "\"Não preciso de site\"",
        quando: "",
        categoria: "objecoes",
        texto: (c) => `Entendo. Só uma curiosidade: quando alguém recebe indicação de vocês e pesquisa ${c.empresa} no Google, o que aparece?

O site ajuda muito nisso, a confirmar a indicação. Mas fica à vontade.`,
      },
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
