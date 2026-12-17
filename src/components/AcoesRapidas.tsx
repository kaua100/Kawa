"use client";

import { useState } from "react";
import { avisar } from "@/lib/api";
import { enviarPeloZap, useZap } from "@/lib/zap";
import { linkMaps, linkZap, qualificar, registrarEnvio, sugestao, temWhatsApp, textoDaMensagem, type DadosQualificacao } from "@/lib/acoes";
import { useEstado } from "@/lib/store";
import type { Lead } from "@/lib/types";
import { IcPino, IcZap } from "./Icones";

/**
 * Botão de WhatsApp em um clique: abre a conversa do lead já com a mensagem
 * certa para a etapa dele e registra o envio no histórico.
 */
export function BotaoZap({ lead, msgId, texto, rotulo, compacto }: { lead: Lead; msgId?: string; texto?: string; rotulo?: string; compacto?: boolean }) {
  const { vendedor } = useEstado();
  const zap = useZap();
  const [enviando, setEnviando] = useState(false);
  const id = msgId ?? sugestao(lead).msg.id;
  const corpo = texto ?? textoDaMensagem(lead, id, vendedor);
  const direto = zap.configurado && zap.conectado && temWhatsApp(lead);
  return (
    <a
      className={`btn zap ${compacto ? "icone" : ""} ${enviando ? "enviando" : ""}`}
      href={linkZap(lead, corpo)}
      target="_blank"
      rel="noopener noreferrer"
      aria-busy={enviando}
      title={
        direto
          ? `Enviar para ${lead.empresa} pelo seu WhatsApp conectado`
          : temWhatsApp(lead)
            ? `Abrir conversa com ${lead.empresa} já com a mensagem`
            : "Sem telefone válido: o WhatsApp vai pedir para você escolher o contato"
      }
      onClick={async (e) => {
        e.stopPropagation();
        if (!direto) {
          registrarEnvio(lead, id);
          avisar(`Mensagem aberta no WhatsApp. Próximo contato agendado.`);
          return;
        }
        e.preventDefault();
        if (enviando) return;
        setEnviando(true);
        try {
          await enviarPeloZap(lead.telefone, corpo, lead.id);
          registrarEnvio(lead, id);
          avisar(`Enviado para ${lead.empresa}. Próximo contato agendado.`);
        } catch (err) {
          avisar(`Não enviou: ${(err as Error).message}`);
        } finally {
          setEnviando(false);
        }
      }}
    >
      <IcZap />
      {!compacto && <span>{enviando ? "Enviando..." : rotulo ?? "WhatsApp"}</span>}
    </a>
  );
}

export function BotaoMaps({ lead, compacto }: { lead: Lead; compacto?: boolean }) {
  return (
    <a
      className={`btn ${compacto ? "icone" : ""}`}
      href={linkMaps(lead)}
      target="_blank"
      rel="noopener noreferrer"
      title={`Ver ${lead.empresa} no Google Maps`}
      onClick={(e) => e.stopPropagation()}
    >
      <IcPino />
      {!compacto && <span>Maps</span>}
    </a>
  );
}

export function SeloTemperatura({ lead, dados, mostrarPontos = false }: { lead?: Lead; dados?: DadosQualificacao; mostrarPontos?: boolean; soBarras?: boolean }) {
  const q = qualificar((dados ?? lead)!);
  const nome = q.temperatura === "quente" ? "Lead quente" : q.temperatura === "morno" ? "Lead morno" : "Lead frio";
  const ic = q.temperatura === "quente" ? "🔥" : q.temperatura === "morno" ? "☀️" : "❄️";
  return (
    <span className={`termo-pill t-${q.temperatura}`} title={q.motivos.length ? q.motivos.join("\n") : "Poucos sinais de interesse"}>
      <span aria-hidden>{ic}</span>{nome}{mostrarPontos ? ` · ${q.pontos}` : ""}
    </span>
  );
}

const CORES = ["#2f7bff", "#19a34a", "#e07b39", "#7c5cc4", "#e2483d", "#0ea5a4", "#c89400", "#db2777"];

/** Cor fixa de cada lead (pelo nome), usada no fundo do card. */
const FUNDOS = ["#2f7bff", "#7c5cc4", "#0ea5a4", "#e07b39", "#db2777", "#19a34a", "#c89400", "#4f46e5"];
export function corDoLead(nome: string) {
  let h = 0;
  for (const ch of nome) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FUNDOS[h % FUNDOS.length];
}

/** Círculo com as iniciais da empresa, cor fixa por nome. */
export function Avatar({ nome, icone }: { nome: string; icone?: string }) {
  const limpo = nome.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).filter((p) => p.length > 2 || /\d/.test(p));
  const ini = ((limpo[0]?.[0] ?? nome[0] ?? "?") + (limpo[1]?.[0] ?? "")).toUpperCase();
  let h = 0;
  for (const ch of nome) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  if (icone) return <span className="avatar avatar-icone" style={{ background: `${CORES[h % CORES.length]}22`, borderColor: `${CORES[h % CORES.length]}55` }} aria-hidden>{icone}</span>;
  return <span className="avatar" style={{ background: CORES[h % CORES.length] }} aria-hidden>{ini}</span>;
}
