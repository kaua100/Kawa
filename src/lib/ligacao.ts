import type { CtxZap } from "./prontas";

export interface FalaLigacao {
  titulo: string;
  texto: string;
}

/** Roteiro curto de ligação: abrir, perguntar, entender, mostrar a solução e combinar o próximo passo. */
export function roteiroLigacao(c: CtxZap): FalaLigacao[] {
  const onde = `${c.termo}${c.cidade ? ` em ${c.cidade}` : ""}`;
  return [
    { titulo: "Abrir", texto: `${c.saudacao}, tudo bem? Aqui é o ${c.vendedorNome}. Falo com o responsável ${c.ref.startsWith("a ") ? "pela" : "pelo"} ${c.ref.replace(/^(o|a) /, "")}?` },
    { titulo: "Motivo", texto: `Encontrei vocês no Google e notei que ainda não têm uma página pra quem procura ${onde}. É proposital ou ainda não pararam pra ver isso?` },
    { titulo: "Entender", texto: `Hoje os clientes chegam mais por indicação, Instagram ou Google?` },
    { titulo: "Solução", texto: `A gente monta o site com botão direto pro WhatsApp e deixa vocês aparecendo pra quem busca ${onde}. Fica pronto em até 4 dias úteis.` },
    { titulo: "Próximo passo", texto: `Posso mandar no WhatsApp um modelo de como ficaria pra vocês?` },
  ];
}
