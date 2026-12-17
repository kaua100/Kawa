"use client";

import { useEffect, useMemo, useState } from "react";
import { calcularMetricas, inicioPeriodo, reais, sugerirPreco, type Periodo } from "@/lib/acoes";
import { paisDoLead } from "@/lib/paises";
import type { Lead } from "@/lib/types";
import { segmentoPorId } from "@/lib/catalogo";
import { useEstado } from "@/lib/store";

const PERIODOS: { id: Periodo; nome: string }[] = [
  { id: "hoje", nome: "Hoje" },
  { id: "semana", nome: "Semana" },
  { id: "mes", nome: "Mês" },
  { id: "tudo", nome: "Tudo" },
];

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "0%");

export default function Resultados() {
  const { leads } = useEstado();
  const [periodo, setPeriodo] = useState<Periodo>("hoje");
  // Vira o dia com o app aberto: zera sozinho.
  const [dia, setDia] = useState(() => new Date().toDateString());
  useEffect(() => {
    const t = setInterval(() => setDia(new Date().toDateString()), 60_000);
    return () => clearInterval(t);
  }, []);
  const m = useMemo(() => calcularMetricas(leads, periodo), [leads, periodo, dia]);
  const maxDia = Math.max(1, ...m.porDia.map((d) => d.mensagens));

  const etapas = [
    { nome: "Chamados", valor: m.chamados, extra: `${m.mensagens} ${m.mensagens === 1 ? "mensagem" : "mensagens"}` },
    { nome: "Interessados", valor: m.responderam, extra: pct(m.responderam, m.chamados) },
    { nome: "Reuniões", valor: m.reunioes, extra: pct(m.reunioes, m.chamados) },
    { nome: "Propostas", valor: m.propostas, extra: pct(m.propostas, m.chamados) },
    { nome: "Fechados", valor: m.fechados, extra: pct(m.fechados, m.chamados) },
  ];
  const topo = Math.max(1, etapas[0].valor);
  const sit = useMemo(() => situacoes(leads, periodo), [leads, periodo, dia]);
  const decididos = sit.fechado.qtd + sit.perdido.qtd;

  return (
    <>
      <div className="topo">
        <div>
        </div>
        <div className="alternar" role="tablist" aria-label="Período">
          {PERIODOS.map((p) => (
            <button key={p.id} role="tab" aria-selected={periodo === p.id} className={periodo === p.id ? "ativo" : ""} onClick={() => setPeriodo(p.id)}>
              {p.nome}
            </button>
          ))}
        </div>
      </div>

      <section className="faturado">
        <div>
          <span className="faturado-rot">Faturado {periodo === "hoje" ? "hoje" : periodo === "semana" ? "na semana" : periodo === "mes" ? "no mês" : "no total"}</span>
          <strong className="faturado-valor">{reais(m.faturado)}</strong>
          <span className="dica">{m.fechados ? `${m.fechados} ${m.fechados === 1 ? "fechado" : "fechados"}, média de ${reais(m.ticketMedio)}` : periodo === "hoje" ? "Nenhum fechado hoje" : periodo === "semana" ? "Nenhum fechado nesta semana" : periodo === "mes" ? "Nenhum fechado neste mês" : "Nenhum fechado ainda"}</span>
        </div>
        <div className="faturado-lado">
          <span className="faturado-rot">Em negociação</span>
          <strong>{reais(m.emNegociacao)}</strong>
        </div>
      </section>

      <div className="taxa">
        <div className="st-fechado"><strong>{pct(sit.fechado.qtd, decididos)}</strong><span>Taxa de fechamento</span></div>
        <div className="st-interessado"><strong>{sit.negociacao.qtd}</strong><span>Em negociação</span></div>
        <div className="st-sem-retorno"><strong>{pct(sit.semRetorno.qtd, sit.total - sit.novo.qtd)}</strong><span>Sem retorno</span></div>
      </div>

      <section className="card pad" style={{ marginBottom: 16 }}>
        <span className="rotulo">Situação dos leads ({sit.total})</span>
        <ul className="situacoes">
          {[
            { cls: "st-fechado", nome: "Fechados", d: sit.fechado, din: "verde" },
            { cls: "st-interessado", nome: "Em negociação", d: sit.negociacao, din: "" },
            { cls: "st-contatado", nome: "Contatados", d: sit.contatado, din: null },
            { cls: "st-sem-retorno", nome: "Sem retorno", d: sit.semRetorno, din: null },
            { cls: "st-perdido", nome: "Não fechou", d: sit.perdido, din: "" },
            { cls: "st-novo", nome: "Novos (ainda não chamados)", d: sit.novo, din: null },
          ].map((x) => (
            <li key={x.nome} className={x.cls}>
              <div className="sm-topo">
                <span className="sm-nome">{x.nome}</span>
                <span className="sm-num">{x.d.qtd}<small>{pct(x.d.qtd, sit.total)}</small></span>
              </div>
              <div className="sm-trilho"><div className="sm-barra" style={{ width: `${sit.total ? Math.max(x.d.qtd ? 3 : 0, (x.d.qtd / sit.total) * 100) : 0}%` }} /></div>
              {x.din !== null && x.d.valor > 0 && (
                <span className={`sm-dinheiro ${x.din}`}>
                  {x.nome === "Fechados" ? `${reais(x.d.valor)} no bolso` : x.nome === "Não fechou" ? `${reais(x.d.valor)} que não entraram` : `${reais(x.d.valor)} em jogo`}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="card pad">
        <span className="rotulo">Funil</span>
        <ol className="conversao">
          {etapas.map((e, i) => (
            <li key={e.nome} className={`conv-${i}`}>
              <div className="conv-barra" style={{ width: `${Math.max(4, (e.valor / topo) * 100)}%` }} />
              <div className="conv-texto">
                <strong>{e.valor}</strong>
                <span>{e.nome}</span>
                <small>{e.extra}</small>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="resultados-grade">
        <section className="card pad">
          <span className="rotulo">14 dias</span>
          <div className="barras" role="img" aria-label="Gráfico de contatos por dia">
            {m.porDia.map((d) => (
              <div key={d.dia} className="barra-col" title={`${d.dia.slice(8, 10)}/${d.dia.slice(5, 7)}: ${d.mensagens}`}>
                <span className="barra-num">{d.mensagens || ""}</span>
                <div className="barra" style={{ height: `${(d.mensagens / maxDia) * 100}%` }} />
                <small>{d.dia.slice(8, 10)}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="card pad">
          {m.porNicho.length === 0 ? (
            <p className="dica">Sem dados ainda</p>
          ) : (
            <table className="tabela">
              <thead><tr><th>Nicho</th><th>Chamados</th><th>Fechados</th><th>Faturado</th></tr></thead>
              <tbody>
                {m.porNicho.map((x) => (
                  <tr key={x.segmento}>
                    <td>{segmentoPorId(x.segmento).nome}</td>
                    <td>{x.chamados}</td>
                    <td>{x.fechados}</td>
                    <td>{reais(x.faturado)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}

interface Fatia { qtd: number; valor: number }

/** Conta os leads pela situação atual. No período, entra o lead que chegou nessa situação dentro dele. */
function situacoes(leads: Lead[], periodo: Periodo) {
  const ini = inicioPeriodo(periodo);
  const z = (): Fatia => ({ qtd: 0, valor: 0 });
  const r = { fechado: z(), negociacao: z(), contatado: z(), semRetorno: z(), perdido: z(), novo: z(), total: 0 };
  for (const l of leads) {
    const quando = l.marcos?.[l.status] ?? l.criadoEm;
    if (ini && quando && quando < ini) continue;
    const valor = paisDoLead(l).id === "BR" ? l.valor ?? sugerirPreco(l).sugerido : 0;
    const f =
      l.status === "fechado" ? r.fechado
      : l.status === "interessado" || l.status === "reuniao" || l.status === "proposta" ? r.negociacao
      : l.status === "contatado" ? r.contatado
      : l.status === "sem-retorno" ? r.semRetorno
      : l.status === "perdido" ? r.perdido
      : r.novo;
    f.qtd++;
    if (f === r.fechado) f.valor += paisDoLead(l).id === "BR" ? l.valor ?? 0 : 0;
    else f.valor += valor;
    r.total++;
  }
  return r;
}
