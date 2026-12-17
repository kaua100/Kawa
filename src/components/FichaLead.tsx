"use client";

import { paisDoLead, PAISES } from "@/lib/paises";
import { useEffect, useState, useRef } from "react";
import { avisar } from "@/lib/api";
import {
  dataCurta,
  hojeISO,
  linkInstagram,
  linkSite,
  linkTelefone,
  passoAtual,
  proximoEfetivo,
  reais,
  ROTEIROS,
  ctxDoLead,
  sugerirPreco,
  sugestao,
  textoDaMensagem,
  type RotaId,
  parcelado, valorTexto } from "@/lib/acoes";
import { SEGMENTOS, TIPOS_CONTATO, servicoPorId } from "@/lib/catalogo";
import { ETAPAS } from "@/lib/prontas";
import { adicionarContato, alterarLead, excluirContato, excluirLead, salvarLead, useEstado } from "@/lib/store";
import type { Lead, TipoContato } from "@/lib/types";
import { BotaoMaps, BotaoZap, SeloTemperatura } from "./AcoesRapidas";
import FormLead from "./FormLead";
import { roteiroLigacao } from "@/lib/ligacao";
import { IcFechar, IcFone, IcInsta, IcSite, IcVoltar, IcConversa, IcSites } from "./Icones";

interface Props {
  leadId: string;
  onFechar: () => void;
  onMensagens: (leadId: string) => void;
  onConversa?: (leadId: string) => void;
  onCriarSite?: (leadId: string) => void;
  onIA?: (leadId: string) => void;
}

/** Ficha do lead: abre por cima de qualquer tela assim que você clica no lead. */
export default function FichaLead({ leadId, onFechar, onMensagens, onConversa, onCriarSite, onIA }: Props) {
  const dadosRef = useRef<HTMLDetailsElement>(null);
  const { leads, vendedor } = useEstado();
  const lead = leads.find((l) => l.id === leadId);
  const [editando, setEditando] = useState(false);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !editando && onFechar();
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [onFechar, editando]);

  if (!lead) return null;

  return (
    <div className="ficha-fundo" onClick={onFechar}>
      <aside className="ficha" role="dialog" aria-label={`Ficha de ${lead.empresa}`} onClick={(e) => e.stopPropagation()}>
        <header className="ficha-topo">
          <button className="voltar" onClick={onFechar}><IcVoltar /> Voltar</button>
          <div className="ficha-titulo">
            <h2>{lead.pais && lead.pais !== "BR" ? `${PAISES[lead.pais].bandeira} ` : ""}{lead.empresa}</h2>
            <p>
              <select
                className="nicho-sel"
                value={lead.segmento}
                onChange={(e) => salvarLead({ ...lead, segmento: e.target.value as Lead["segmento"] })}
                aria-label="Nicho da empresa"
              >
                {SEGMENTOS.map((sg) => <option key={sg.id} value={sg.id}>{sg.nome}</option>)}
              </select>
              {lead.cidade ? <span>{lead.cidade}</span> : null}
            </p>
          </div>
          <SeloTemperatura lead={lead} />
        </header>

        <div className="ficha-corpo">
          <Situacao lead={lead} />

          <div className="ficha-site">
            <button
              className="btn"
              onClick={() => {
                const d = dadosRef.current;
                if (!d) return;
                d.open = true;
                d.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              Ver informações
            </button>
            {onCriarSite && (
              <button className="btn prim" onClick={() => onCriarSite(lead.id)}>
                <IcSites /><span>{lead.linkDemo ? "Editar site" : "Criar site para esta empresa"}</span>
              </button>
            )}
            {lead.linkDemo && (
              <a className="btn" href={lead.linkDemo} target="_blank" rel="noopener noreferrer">
                <IcSite /><span>Ver site no ar</span>
              </a>
            )}
          </div>

          <Roteiro key={lead.id} lead={lead} vendedor={vendedor} onMensagens={() => onMensagens(lead.id)} />

          <div className="contatos-rapidos">
            <BotaoMaps lead={lead} />
            {onConversa && lead.telefone && <button className="btn" onClick={() => onConversa(lead.id)}><IcConversa /><span>Conversa</span></button>}
            {linkTelefone(lead) && <a className="btn" href={linkTelefone(lead)}><IcFone /><span>Ligar</span></a>}
            {linkInstagram(lead) && <a className="btn" href={linkInstagram(lead)} target="_blank" rel="noopener noreferrer"><IcInsta /><span>Instagram</span></a>}
            {lead.site && <a className="btn" href={linkSite(lead.site)} target="_blank" rel="noopener noreferrer"><IcSite /><span>Site</span></a>}
          </div>

          <Negocio lead={lead} />

          <details className="dobra" ref={dadosRef}>
            <summary>Dados da empresa</summary>
          <dl className="dados">
            <dt>Responsável</dt><dd>{lead.responsavel || "Não informado"}</dd>
            <dt>WhatsApp</dt><dd>{lead.telefone || "Sem telefone"}</dd>
            <dt>Site</dt>
            <dd>
              {lead.siteStatus === "nao-encontrado" || !lead.site ? (
                <span className="tag laranja">Não tem site</span>
              ) : (
                <>
                  <span style={{ overflowWrap: "anywhere" }}>{lead.site}</span>{" "}
                  {lead.siteStatus === "desatualizado" && <span className="tag laranja">Desatualizado</span>}
                </>
              )}
            </dd>
            {lead.endereco && (<><dt>Endereço</dt><dd>{lead.endereco}</dd></>)}
            <dt>Oferecer</dt><dd>{servicoPorId(lead.servicoInteresse).nome}</dd>
            {lead.infoPublica && (<><dt>Observações</dt><dd>{lead.infoPublica}</dd></>)}
            {lead.linkDemo && (<><dt>Site demonstrativo</dt><dd style={{ overflowWrap: "anywhere" }}>{lead.linkDemo}</dd></>)}
          </dl>
          </details>

          <details className="dobra">
            <summary>Histórico ({lead.contatos.length})</summary>
            <Historico lead={lead} />
          </details>

          <div className="ficha-rodape">
            <button className="btn" onClick={() => setEditando(true)}>Editar dados</button>
            {onIA && <button className="btn" onClick={() => onIA(lead.id)}>Gerar com IA</button>}
            <button
              className="btn perigo"
              onClick={() => {
                if (confirm(`Excluir ${lead.empresa}? O histórico de contatos será apagado.`)) {
                  excluirLead(lead.id);
                  onFechar();
                }
              }}
            >
              Excluir lead
            </button>
          </div>
        </div>
      </aside>

      {editando && (
        <FormLead
          inicial={lead}
          onFechar={() => setEditando(false)}
          onSalvar={(l) => {
            salvarLead(l);
            setEditando(false);
            avisar("Lead salvo");
          }}
        />
      )}
    </div>
  );
}

type AbaFicha = "whats" | "objecoes" | "follow" | "ligacao";
const ABAS_FICHA: { id: AbaFicha; nome: string }[] = [
  { id: "whats", nome: "WhatsApp" },
  { id: "objecoes", nome: "Objeções" },
  { id: "follow", nome: "Follow-up" },
  { id: "ligacao", nome: "Ligação" },
];

function Roteiro({ lead, vendedor }: { lead: Lead; vendedor: string; onMensagens: () => void }) {
  const [aba, setAba] = useState<AbaFicha>("whats");
  const prox = proximoEfetivo(lead);
  return (
    <section className="roteiro">
      <div className="ficha-abas" role="tablist" aria-label="O que mandar">
        {ABAS_FICHA.map((a) => (
          <button key={a.id} role="tab" aria-selected={aba === a.id} className={aba === a.id ? "ativo" : ""} onClick={() => setAba(a.id)}>
            {a.nome}
          </button>
        ))}
      </div>

      {aba === "whats" && <AbaWhats key={`${lead.contatos.length}:${lead.status}:${lead.roteiro}`} lead={lead} vendedor={vendedor} />}
      {aba === "objecoes" && <AbaObjecoes lead={lead} vendedor={vendedor} />}
      {aba === "follow" && <AbaFollow lead={lead} vendedor={vendedor} />}
      {aba === "ligacao" && <AbaLigacao lead={lead} vendedor={vendedor} />}

      <div className="agenda">
        <span>Chamar de novo</span>
        <input
          type="date"
          value={prox ?? ""}
          min={hojeISO()}
          onChange={(e) => alterarLead(lead.id, (l) => ({ ...l, proximoContato: e.target.value || undefined }))}
          aria-label="Data do próximo contato"
        />
        {prox && prox <= hojeISO() && <span className="tag amarelo">{prox < hojeISO() ? `Era ${dataCurta(prox)}` : "Hoje"}</span>}
      </div>
    </section>
  );
}

/** Texto editável + enviar no WhatsApp + copiar. */
function CartaoMsg({ lead, vendedor, msgId, titulo }: { lead: Lead; vendedor: string; msgId: string; titulo: string }) {
  const [texto, setTexto] = useState(() => textoDaMensagem(lead, msgId, vendedor));
  return (
    <div className="passo-card">
      <div className="passo-topo"><b>{titulo}</b></div>
      <textarea
        className="msg-texto"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        rows={Math.min(9, texto.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 44)), 1))}
        aria-label="Texto da mensagem"
      />
      <div className="proxima-acoes">
        <BotaoZap lead={lead} msgId={msgId} texto={texto} rotulo="Enviar no WhatsApp" />
        <button
          className="btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(texto);
              avisar("Copiado");
            } catch {
              avisar("Não foi possível copiar");
            }
          }}
        >
          Copiar
        </button>
      </div>
    </div>
  );
}

function AbaWhats({ lead, vendedor }: { lead: Lead; vendedor: string }) {
  const rota: RotaId = lead.roteiro ?? "conversa";
  const atual = passoAtual(lead, rota);
  const passos = ROTEIROS[rota].passos;
  const sugerida = sugestao(lead).msg.id;
  const noRoteiro = passos.findIndex((p) => p.msg === sugerida);
  const [indice, setIndice] = useState(noRoteiro >= 0 ? noRoteiro : atual.indice);
  const msgId = passos[Math.min(indice, passos.length - 1)].msg;
  return (
    <>
      <div className="roteiro-cab">
        <div className="alternar peq" role="tablist" aria-label="Caminho da conversa">
          {(Object.keys(ROTEIROS) as RotaId[]).map((r) => (
            <button key={r} role="tab" aria-selected={rota === r} className={rota === r ? "ativo" : ""} onClick={() => { setIndice(0); alterarLead(lead.id, (l) => ({ ...l, roteiro: r })); }}>
              {ROTEIROS[r].nome}
            </button>
          ))}
        </div>
      </div>
      <ol className="passos">
        {passos.map((p, i) => {
          const feito = atual.enviados.has(p.msg);
          return (
            <li key={p.msg}>
              <button className={`passo ${feito ? "feito" : ""} ${i === indice ? "agora" : ""}`} onClick={() => setIndice(i)} aria-current={i === indice ? "step" : undefined}>
                <span className="passo-num">{feito ? "✓" : i + 1}</span>
                <span className="passo-nome">{p.nome}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <CartaoMsg key={msgId} lead={lead} vendedor={vendedor} msgId={msgId} titulo={`${indice + 1}. ${passos[indice].nome}`} />
    </>
  );
}

const OBJECOES = ETAPAS.find((e) => e.id === "objecoes")!.mensagens;
const GRUPOS_OBJ = [...new Set(OBJECOES.map((m) => m.grupo ?? m.titulo))];

function AbaObjecoes({ lead, vendedor }: { lead: Lead; vendedor: string }) {
  const [grupo, setGrupo] = useState(GRUPOS_OBJ[0]);
  const passos = OBJECOES.filter((m) => (m.grupo ?? m.titulo) === grupo);
  const [i, setI] = useState(0);
  const enviados = new Set(lead.contatos.map((c) => c.msgId));
  const m = passos[Math.min(i, passos.length - 1)];
  return (
    <>
      <div className="chips-obj" role="listbox" aria-label="Objeção">
        {GRUPOS_OBJ.map((g) => (
          <button key={g} role="option" aria-selected={g === grupo} className={`chip ${g === grupo ? "ativo" : ""}`} onClick={() => { setGrupo(g); setI(0); }}>
            “{g}”
          </button>
        ))}
      </div>
      {passos.length > 1 && (
        <ol className="passos">
          {passos.map((p, k) => (
            <li key={p.id}>
              <button className={`passo ${enviados.has(p.id) ? "feito" : ""} ${k === i ? "agora" : ""}`} onClick={() => setI(k)}>
                <span className="passo-num">{enviados.has(p.id) ? "✓" : k + 1}</span>
                <span className="passo-nome">{p.titulo}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <CartaoMsg key={m.id} lead={lead} vendedor={vendedor} msgId={m.id} titulo={passos.length > 1 ? `${i + 1}. ${m.titulo}` : m.titulo} />
    </>
  );
}

const FOLLOWS = ETAPAS.find((e) => e.id === "followup")!.mensagens;

function AbaFollow({ lead, vendedor }: { lead: Lead; vendedor: string }) {
  const enviados = new Set(lead.contatos.map((c) => c.msgId));
  const [id, setId] = useState(() => FOLLOWS.find((f) => !enviados.has(f.id))?.id ?? FOLLOWS[0].id);
  const m = FOLLOWS.find((f) => f.id === id)!;
  return (
    <>
      <div className="chips-obj">
        {FOLLOWS.map((f) => (
          <button key={f.id} className={`chip ${f.id === id ? "ativo" : ""}`} onClick={() => setId(f.id)}>
            {enviados.has(f.id) ? "✓ " : ""}{f.titulo}
          </button>
        ))}
      </div>
      <CartaoMsg key={m.id} lead={lead} vendedor={vendedor} msgId={m.id} titulo={m.titulo} />
    </>
  );
}

function AbaLigacao({ lead, vendedor }: { lead: Lead; vendedor: string }) {
  const falas = roteiroLigacao(ctxDoLead(lead, vendedor));
  const tel = linkTelefone(lead);
  return (
    <>
      {tel ? (
        <a className="btn prim grande ligar" href={tel}><IcFone /><span>Ligar para {lead.telefone}</span></a>
      ) : (
        <p className="dica">Sem telefone cadastrado.</p>
      )}
      <ol className="falas">
        {falas.map((f, k) => (
          <li key={f.titulo}>
            <span className="fala-num">{k + 1}</span>
            <div>
              <b>{f.titulo}</b>
              <p>{f.texto}</p>
            </div>
          </li>
        ))}
      </ol>
      <button
        className="btn"
        onClick={() => {
          adicionarContato(lead.id, { data: new Date().toISOString(), tipo: "ligacao", resumo: "Ligou para o lead" });
          avisar("Ligação registrada");
        }}
      >
        Registrar que liguei
      </button>
    </>
  );
}

function Historico({ lead }: { lead: Lead }) {
  const [tipo, setTipo] = useState<TipoContato>("ligacao");
  const [resumo, setResumo] = useState("");
  const registrar = () => {
    if (!resumo.trim()) return;
    adicionarContato(lead.id, { data: new Date().toISOString(), tipo, resumo: resumo.trim() });
    setResumo("");
  };

  return (
    <section>
      <div className="registrar">
        <select className="sel" value={tipo} onChange={(e) => setTipo(e.target.value as TipoContato)} aria-label="Tipo de contato">
          {TIPOS_CONTATO.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select>
        <input
          className="sel"
          placeholder="O que foi conversado?"
          value={resumo}
          onChange={(e) => setResumo(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && registrar()}
        />
        <button className="btn" onClick={registrar}>Anotar</button>
      </div>
      {lead.contatos.length === 0 ? (
        <p className="dica">Ainda não houve contato com esta empresa.</p>
      ) : (
        <ul className="timeline">
          {lead.contatos.slice().reverse().map((c) => (
            <li key={c.id}>
              <span>
                <small>
                  {new Date(c.data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}, {TIPOS_CONTATO.find((t) => t.id === c.tipo)?.nome}
                </small>
                {c.resumo}
              </span>
              <button className="btn icone peq" onClick={() => excluirContato(lead.id, c.id)} aria-label="Apagar anotação"><IcFechar /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Negocio({ lead }: { lead: Lead }) {
  const preco = sugerirPreco(lead);
  const fechado = lead.status === "fechado";
  return (
    <section className={`negocio ${fechado ? "neg-fechado" : ["interessado", "reuniao", "proposta"].includes(lead.status) ? "neg-andamento" : lead.status === "perdido" ? "neg-perdido" : ""}`}>
      <div className="preco">
        <span className="neg-rot">{fechado ? "Fechado" : ["interessado", "reuniao", "proposta"].includes(lead.status) ? "Em negociação" : "Valor sugerido"}</span>
        <strong>{valorTexto(lead, lead.valor ?? preco.sugerido)}{preco.mensal ? "/mês" : ""}</strong>
        {!preco.mensal && paisDoLead(lead).id === "BR" && (() => {
          const p = parcelado(lead.valor ?? preco.sugerido);
          return <small className="preco-parc">ou {p.vezes}x de {reais(p.parcela)} ({reais(p.total)})</small>;
        })()}
        <span className={`pot pot-${preco.potencial}`} title={preco.fatores.join("\n")}>
          Potencial {preco.potencial === "medio" ? "médio" : preco.potencial}
        </span>
      </div>
      <div className="negocio-campos">
        {(lead.status === "reuniao" || lead.reuniaoData) && (
          <label className="campo">
            <span>Reunião</span>
            <input
              type="datetime-local"
              value={lead.reuniaoData ?? ""}
              onChange={(e) =>
                alterarLead(lead.id, (l) => ({
                  ...l,
                  reuniaoData: e.target.value || undefined,
                  proximoContato: e.target.value ? e.target.value.slice(0, 10) : l.proximoContato,
                }))
              }
            />
          </label>
        )}
        {(fechado || lead.status === "proposta" || lead.valor) && (
          <label className="campo">
            <span>{fechado ? "Valor fechado (R$)" : "Valor da proposta (R$)"}</span>
            <input
              type="number"
              min={0}
              step={50}
              inputMode="numeric"
              placeholder={String(preco.sugerido)}
              value={lead.valor ?? ""}
              onChange={(e) => alterarLead(lead.id, (l) => ({ ...l, valor: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </label>
        )}
        {fechado && !lead.valor && (
          <button className="btn peq" onClick={() => alterarLead(lead.id, (l) => ({ ...l, valor: preco.sugerido }))}>
            Usar {valorTexto(lead, preco.sugerido)}
          </button>
        )}
      </div>
    </section>
  );
}

/** Botões grandes para marcar em que parte o lead está. Tudo vai para as métricas. */
const SITUACOES: { id: Lead["status"]; nome: string; grupo: Lead["status"][]; icone: string }[] = [
  { id: "novo", nome: "Novo", grupo: ["novo"], icone: "•" },
  { id: "contatado", nome: "Contatado", grupo: ["contatado"], icone: "→" },
  { id: "proposta", nome: "Em negociação", grupo: ["interessado", "reuniao", "proposta"], icone: "⇄" },
  { id: "fechado", nome: "Fechado", grupo: ["fechado"], icone: "✓" },
  { id: "sem-retorno", nome: "Sem retorno", grupo: ["sem-retorno"], icone: "…" },
  { id: "perdido", nome: "Não fechou", grupo: ["perdido"], icone: "✕" },
];

function Situacao({ lead }: { lead: Lead }) {
  const marcar = (s: (typeof SITUACOES)[number]) => {
    if (s.grupo.includes(lead.status)) return;
    const comValor = s.id === "proposta" || s.id === "fechado";
    salvarLead({ ...lead, status: s.id, valor: comValor ? lead.valor ?? sugerirPreco(lead).sugerido : lead.valor });
    avisar(`Marcado como ${s.nome}`);
  };
  return (
    <section className="situacao" aria-label="Em que parte está este lead">
      <span className="rotulo">Em que parte está?</span>
      <div className="situacao-grade" role="radiogroup">
        {SITUACOES.map((s) => {
          const ativo = s.grupo.includes(lead.status);
          return (
            <button key={s.id} role="radio" aria-checked={ativo} className={`sit-btn st-${s.id} ${ativo ? "ativo" : ""}`} onClick={() => marcar(s)}>
              <span className="sit-ic" aria-hidden>{s.icone}</span>
              {s.nome}
            </button>
          );
        })}
      </div>
    </section>
  );
}
