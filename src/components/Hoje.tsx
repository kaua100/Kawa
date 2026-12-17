"use client";

import { PAISES } from "@/lib/paises";
import { useMemo, useState } from "react";
import { FASES, faseDoLead, oQueFazer, adiar, calcularMetricas, filaDeHoje, reais, sugerirPreco, sugestao, type ItemFila, valorTexto } from "@/lib/acoes";
import { STATUS, segmentoPorId } from "@/lib/catalogo";
import { excluirVariosLeads, limparInicio, useEstado } from "@/lib/store";
import { avisar } from "@/lib/api";
import { Avatar, BotaoMaps, BotaoZap, SeloTemperatura, corDoLead } from "./AcoesRapidas";
import { ICONE_NICHO } from "@/lib/icones-nicho";
import { IcAmanha, IcLixeira } from "./Icones";
import { BarraFases } from "./Leads";
import { FaixaInstalar } from "./Instalar";

const POR_PAGINA = 15;

export default function Hoje({ onAbrir, onBuscar, onFunil, onResultados }: { onAbrir: (id: string) => void; onBuscar: () => void; onFunil: () => void; onResultados: () => void }) {
  const { leads, vendedor } = useEstado();
  const semana = useMemo(() => calcularMetricas(leads, "semana"), [leads]);
  const hoje = useMemo(() => calcularMetricas(leads, "hoje"), [leads]);
  const fila = useMemo(() => filaDeHoje(leads), [leads]);
  const [limite, setLimite] = useState(POR_PAGINA);
  const data = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const nome = vendedor.trim().split(" ")[0];

  const retornos = fila.filter((i) => i.motivo !== "novo");
  const novos = fila.filter((i) => i.motivo === "novo");

  return (
    <>
      <FaixaInstalar />
      <section className="hoje-cab">
        <div className="hoje-esq">
          <p className="hoje-data">{data.charAt(0).toUpperCase() + data.slice(1)}{nome ? `, ${nome}` : ""}</p>
          <h1 className="hoje-titulo"><span className="hoje-frase">Seu dia de hoje</span></h1>
        </div>
        <button className="hoje-semana" onClick={onResultados} aria-label="Ver métricas">
          <span className="hs-azul"><b>{hoje.chamados}</b>{hoje.chamados === 1 ? "chamado" : "chamados"} hoje</span>
          <span className="hs-laranja"><b>{hoje.reunioes}</b>{hoje.reunioes === 1 ? "reunião" : "reuniões"} hoje</span>
          <span className="hs-verde"><b>{hoje.fechados}</b>{hoje.fechados === 1 ? "fechado" : "fechados"} hoje</span>
          <span className="destaque"><b>{reais(hoje.faturado)}</b>fechado hoje</span>
          <span className="destaque fraco"><b>{reais(semana.faturado)}</b>na semana</span>
        </button>
      </section>


      {fila.length > 0 && (
        <div className="limpar-inicio">
          <span>{fila.length} {fila.length === 1 ? "lead" : "leads"} no Início · sem contato em 7 dias sai sozinho</span>
          <button
            className="btn lixeira"
            aria-label="Limpar tudo do Início"
            onClick={() => {
              const nunca = fila.filter((x) => x.lead.contatos.length === 0).map((x) => x.lead.id);
              const resto = fila.filter((x) => x.lead.contatos.length > 0).map((x) => x.lead.id);
              const txt = `Limpar tudo do Início?\n\n${nunca.length} ${nunca.length === 1 ? "lead nunca chamado será excluído" : "leads nunca chamados serão excluídos"}.` + (resto.length ? `\n${resto.length} já ${resto.length === 1 ? "chamado sai" : "chamados saem"} do Início, mas ${resto.length === 1 ? "fica salvo" : "ficam salvos"} em Leads.` : "") + "\n\nNão dá para desfazer.";
              if (!confirm(txt)) return;
              excluirVariosLeads(nunca);
              limparInicio(resto);
              avisar("Início limpo");
            }}
          >
            <IcLixeira /> Limpar tudo
          </button>
        </div>
      )}

      {fila.length === 0 ? (
        <div className="card vazio">
          <p className="vazio-titulo">{leads.length ? "Tudo em dia." : "Nenhuma empresa ainda."}</p>
          <button className="btn prim grande" onClick={onBuscar}>Buscar empresas</button>
        </div>
      ) : (
        <ol className="grade-cartoes">
          {fila.slice(0, limite).map((item) => (
            <Linha key={item.lead.id} item={item} onAbrir={onAbrir} />
          ))}
        </ol>
      )}
      {fila.length > limite && (
        <button className="btn mais" onClick={() => setLimite((n) => n + POR_PAGINA)}>
          Mostrar mais {Math.min(POR_PAGINA, fila.length - limite)}
        </button>
      )}
    </>
  );
}

function Linha({ item, onAbrir }: { item: ItemFila; onAbrir: (id: string) => void }) {
  const { lead, motivo } = item;
  const { msg } = sugestao(lead);
  const selo =
    motivo === "novo" ? <span className="tag azul">Novo</span>
    : motivo === "atrasado" ? <span className="tag vermelho">Atrasado</span>
    : <span className="tag amarelo">Retorno</span>;

  return (
    <li
      className={`cartao-lead f-${faseDoLead(lead)}`}
      style={{ "--cl": corDoLead(lead.empresa) } as React.CSSProperties}
      role="button"
      tabIndex={0}
      onClick={() => onAbrir(lead.id)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onAbrir(lead.id))}
    >
      <div className="cl-topo">
        <Avatar nome={lead.empresa} icone={ICONE_NICHO[lead.segmento]} />
        <div className="cl-nome">
          <b>{lead.pais && lead.pais !== "BR" ? `${PAISES[lead.pais].bandeira} ` : ""}{lead.empresa}</b>
          <small>{segmentoPorId(lead.segmento).nome}{lead.cidade ? `, ${lead.cidade.split("/")[0]}` : ""}</small>
        </div>
        <div className="cl-direita">
            <strong className="cl-valor">{valorTexto(lead, lead.valor ?? sugerirPreco(lead).sugerido)}</strong>
            <SeloTemperatura lead={lead} soBarras />
          </div>
      </div>
      <BarraFases lead={lead} />
          <div className="cl-base">
            <div className="cl-status">
        <span className="cl-fase">{FASES[faseDoLead(lead)].nome}</span>
        <span className={`cl-fazer p-${oQueFazer(lead).tipo}`}>{oQueFazer(lead).texto}</span>
            </div>
            <div className="cl-acoes">
        <BotaoZap lead={lead} compacto />
        <BotaoMaps lead={lead} compacto />
        <button
          className="btn icone"
          onClick={(e) => {
            e.stopPropagation();
            adiar(lead, 1);
          }}
          title="Deixar para amanhã"
          aria-label="Deixar para amanhã"
        >
          <IcAmanha />
        </button>
            </div>
          </div>
    </li>
  );
}
