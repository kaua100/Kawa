"use client";

/* Estratégia: o que falar no WhatsApp e na ligação.
   As mensagens para mandar ficam dentro de cada lead (abas WhatsApp, Objeções, Follow-up e Ligação). */

export type AbaCentral = "prontas" | "biblioteca" | "objecoes" | "gerador" | "favoritos" | "historico";

interface Props {
  aba?: AbaCentral;
  setAba?: (a: AbaCentral) => void;
  leadInicial?: string | null;
  temIA?: boolean;
  onCadastrar: () => void;
}

const WHATS = [
  { t: "Cumprimente", d: "Só \"Bom dia, tudo bem?\". Espere responder." },
  { t: "Peça para tirar uma dúvida", d: "Diga seu nome e onde achou a empresa. Pergunta curta." },
  { t: "Faça a pergunta", d: "Notou que não têm página no Google. É proposital?" },
  { t: "Mostre a ideia", d: "Pergunte se pode mostrar o modelo. Depois mande o link." },
  { t: "Diga o que inclui", d: "Serviços, botão do WhatsApp, domínio e hospedagem. Pronto em 4 dias úteis." },
  { t: "Valor só se perguntarem", d: "Valor, parcelado e R$ 40/ano do domínio. Sem mensalidade." },
  { t: "Feche", d: "Peça logo e fotos, nome, CPF ou CNPJ, e-mail e telefone." },
];

const LIGACAO = [
  { t: "Abra", d: "Saudação, seu nome e peça o responsável." },
  { t: "Motivo em uma frase", d: "Viu no Google que não têm página. É proposital?" },
  { t: "Escute", d: "Pergunte de onde vêm os clientes hoje. Deixe falar." },
  { t: "Solução", d: "Site com WhatsApp, aparecendo no Google, pronto em 4 dias úteis." },
  { t: "Próximo passo", d: "Peça para mandar o modelo no WhatsApp. Não feche por telefone." },
];

const REGRAS = [
  "Mensagens curtas. Uma ideia por mensagem.",
  "Pergunte antes de explicar: entenda o porquê, depois mostre a solução.",
  "Fale com o negócio (vocês), não com a pessoa.",
  "Objeção não é \"não\": pergunte o motivo com calma, sem insistir.",
  "Sem resposta? Use o Follow-up dentro do lead.",
];

export default function Central(_: Props) {
  return (
    <div className="estrategia">
      <p className="dica" style={{ marginTop: 0 }}>
        Tudo o que você manda fica dentro do lead: abra o lead e use as abas <b>WhatsApp</b>, <b>Objeções</b>, <b>Follow-up</b> e <b>Ligação</b>.
      </p>
      <div className="estrategia-grade">
        <section className="card estrategia-card">
          <h2>WhatsApp</h2>
          <ol>
            {WHATS.map((p) => (
              <li key={p.t}><b>{p.t}</b><span>{p.d}</span></li>
            ))}
          </ol>
        </section>
        <section className="card estrategia-card">
          <h2>Ligação</h2>
          <ol>
            {LIGACAO.map((p) => (
              <li key={p.t}><b>{p.t}</b><span>{p.d}</span></li>
            ))}
          </ol>
        </section>
      </div>
      <section className="card estrategia-card">
        <h2>Regras de ouro</h2>
        <ul>
          {REGRAS.map((r) => <li key={r}><span>{r}</span></li>)}
        </ul>
      </section>
    </div>
  );
}
