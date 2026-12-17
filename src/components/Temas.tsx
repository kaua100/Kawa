"use client";

import { useEffect, useState } from "react";

export const TEMAS = [
  { id: "grafite", nome: "Grafite", cor: "#16181d" },
  { id: "branco", nome: "Branco", cor: "#ffffff" },
  { id: "roxo", nome: "Roxo", cor: "#6d28d9" },
] as const;
type TemaId = (typeof TEMAS)[number]["id"];

function useTema() {
  const [tema, setTema] = useState<TemaId>("grafite");
  useEffect(() => {
    const t = document.documentElement.dataset.tema as TemaId | undefined;
    if (t) setTema(t);
  }, []);
  const mudar = (t: TemaId) => {
    setTema(t);
    if (t === "grafite") delete document.documentElement.dataset.tema;
    else document.documentElement.dataset.tema = t;
    try { localStorage.setItem("mindstrat:tema", t); } catch {}
  };
  return { tema, mudar };
}

/** Três bolinhas para escolher a cor do painel. */
export function EscolherTema() {
  const { tema, mudar } = useTema();
  return (
    <div className="temas" role="radiogroup" aria-label="Cores do painel">
      <span>Cores</span>
      {TEMAS.map((t) => (
        <button key={t.id} role="radio" aria-checked={tema === t.id} title={t.nome} className={tema === t.id ? "ativo" : ""} style={{ background: t.cor }} onClick={() => mudar(t.id)}>
          <span className="sr">{t.nome}</span>
        </button>
      ))}
    </div>
  );
}

/** Botão do celular: troca para a próxima cor. */
export function TrocarTema() {
  const { tema, mudar } = useTema();
  const i = TEMAS.findIndex((t) => t.id === tema);
  const prox = TEMAS[(i + 1) % TEMAS.length];
  return (
    <button className="sair-mobile tema-mobile" onClick={() => mudar(prox.id)} aria-label={`Mudar cor do painel para ${prox.nome}`} title={`Cor: ${TEMAS[i]?.nome ?? "Grafite"}`}>
      <span style={{ background: TEMAS[i]?.cor ?? "#16181d" }} />
    </button>
  );
}
