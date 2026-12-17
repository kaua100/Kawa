"use client";

import { useCallback, useEffect, useState } from "react";
import BuscarLeads from "@/components/BuscarLeads";
import Central, { type AbaCentral } from "@/components/Central";
import FichaLead from "@/components/FichaLead";
import Hoje from "@/components/Hoje";
import { PassosIphone, useInstalar } from "@/components/Instalar";
import Configuracoes from "@/components/Configuracoes";
import { EscolherTema, TrocarTema } from "@/components/Temas";
import Conversas from "@/components/Conversas";
import CriarSites from "@/components/CriarSites";
import { IcBusca, IcConfig, IcGrafico, IcHoje, IcLeads, IcSair, IcSites, IcVoltar } from "@/components/Icones";
import Leads from "@/components/Leads";
import Login, { NovaSenha } from "@/components/Login";
import Resultados from "@/components/Resultados";
import { useIntegracoes } from "@/lib/api";
import { carregarDados, definirVendedor, exportarDados, importarDados, limparDados, useEstado } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { montarConversas, useConversas, useRegistrarRespostas } from "@/lib/conversas";
import { useZap } from "@/lib/zap";

type Tela = "hoje" | "leads" | "funil" | "buscar" | "conversas" | "sites" | "central" | "resultados" | "config";

interface Rota {
  tela: Tela;
  ficha: string | null;
  aba?: AbaCentral;
  lead?: string | null;
  conversa?: string;
}

export default function Home() {
  const [sessao, setSessao] = useState<"verificando" | "fora" | "dentro" | "nova-senha">("verificando");
  const [email, setEmail] = useState("");
  const [foto, setFoto] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setEmail(data.session.user.email ?? "");
        setFoto((data.session.user.user_metadata?.foto as string) ?? "");
        setSessao("dentro");
        carregarDados(data.session.user.id);
      } else setSessao("fora");
    });
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      if (evento === "PASSWORD_RECOVERY") return setSessao("nova-senha");
      if (evento === "SIGNED_IN" && s) {
        setEmail(s.user.email ?? "");
        setFoto((s.user.user_metadata?.foto as string) ?? "");
        setSessao((atual) => {
          if (atual !== "dentro") carregarDados(s.user.id);
          return atual === "nova-senha" ? atual : "dentro";
        });
      }
      if (evento === "SIGNED_OUT") {
        limparDados();
        setSessao("fora");
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (sessao === "verificando") return <div className="tela-carregando"><img className="splash-logo" src="/ms-logo-512.png" alt="Mindstrat" /><span className="spinner" /></div>;
  if (sessao === "fora") return <Login />;
  if (sessao === "nova-senha") return <NovaSenha onPronto={() => setSessao("dentro")} />;
  return <App email={email} foto={foto} setFoto={setFoto} />;
}

const NAV: { tela: Tela; nome: string; curto: string; Icone: () => React.ReactElement }[] = [
  { tela: "hoje", nome: "Início", curto: "Início", Icone: IcHoje },
  { tela: "leads", nome: "Leads", curto: "Leads", Icone: IcLeads },
  { tela: "buscar", nome: "Buscar empresas", curto: "Buscar", Icone: IcBusca },
  { tela: "sites", nome: "Criar Sites", curto: "Sites", Icone: IcSites },
  { tela: "resultados", nome: "Resultados", curto: "Métricas", Icone: IcGrafico },
];

const TITULO: Record<Tela, string> = {
  hoje: "Início",
  leads: "Leads",
  funil: "Funil",
  buscar: "Buscar empresas",
  conversas: "Conversas",
  sites: "Criar Sites",
  central: "Estratégia",
  resultados: "Resultados",
  config: "Configurações",
};

/** Recorta a imagem em quadrado e diminui para caber no perfil. */
function escolherFoto(): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return reject(new Error("sem arquivo"));
      const img = new Image();
      img.onload = () => {
        const lado = Math.min(img.width, img.height);
        const c = document.createElement("canvas");
        c.width = c.height = 200;
        c.getContext("2d")!.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 200, 200);
        URL.revokeObjectURL(img.src);
        resolve(c.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => reject(new Error("imagem inválida"));
      img.src = URL.createObjectURL(f);
    };
    input.click();
  });
}

function Avatar({ foto, letra }: { foto: string; letra: string }) {
  return foto ? <img src={foto} alt="Sua foto" /> : <>{letra}</>;
}

function App({ email, foto, setFoto }: { email: string; foto: string; setFoto: (f: string) => void }) {
  const { leads, vendedor, carregando } = useEstado();
  const integ = useIntegracoes();
  const [rota, setRota] = useState<Rota>({ tela: "hoje", ficha: null });
  const [toast, setToast] = useState("");
  const [menuConta, setMenuConta] = useState(false);
  const [passosIphone, setPassosIphone] = useState(false);
  const [perfil, setPerfil] = useState(false);
  const letra = (vendedor || email || "?")[0].toUpperCase();
  const trocarFoto = async () => {
    try {
      const nova = await escolherFoto();
      setFoto(nova);
      const { error } = await supabase.auth.updateUser({ data: { foto: nova } });
      setToast(error ? "Não foi possível salvar a foto" : "Foto atualizada");
    } catch {
      /* cancelou */
    }
  };
  const inst = useInstalar();
  const zap = useZap(true);
  const conversas = useConversas();
  useRegistrarRespostas(leads);
  const naoLidas = montarConversas(conversas.msgs, conversas.lidas, leads).reduce((n, c) => n + (c.naoLidas ? 1 : 0), 0);

  // Navegação ligada ao histórico do navegador: o botão voltar do celular funciona.
  useEffect(() => {
    window.history.replaceState({ tela: "hoje", ficha: null }, "");
    const pop = (e: PopStateEvent) => setRota((e.state as Rota) ?? { tela: "hoje", ficha: null });
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);

  const ir = useCallback((nova: Partial<Rota>) => {
    setRota((atual) => {
      const r: Rota = { ...atual, ficha: null, ...nova };
      window.history.pushState(r, "");
      window.scrollTo({ top: 0 });
      return r;
    });
  }, []);

  const abrirFicha = useCallback((id: string) => {
    setRota((atual) => {
      const r = { ...atual, ficha: id };
      window.history.pushState(r, "");
      return r;
    });
  }, []);

  const voltar = useCallback(() => window.history.back(), []);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const ouvir = (e: Event) => {
      setToast((e as CustomEvent<string>).detail);
      clearTimeout(t);
      t = setTimeout(() => setToast(""), 2800);
    };
    window.addEventListener("aviso", ouvir);
    return () => window.removeEventListener("aviso", ouvir);
  }, []);

  const exportar = () => {
    const blob = new Blob([exportarDados()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mindstrat-prospector-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const importar = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return;
      try {
        await importarDados(await f.text());
        setToast("Dados importados");
      } catch {
        setToast("Arquivo inválido");
      }
    };
    input.click();
  };

  const telaNav = rota.tela === "funil" ? "leads" : rota.tela;

  return (
    <div className="app">
      <aside className="side">
        <div className="marca">
          <img className="marca-sinal marca-img" src="/logo-m.png?v=2" alt="" aria-hidden />
          <div>
            <b>Mindstrat</b>
            <small>Prospector</small>
          </div>
        </div>
        <nav className="nav" aria-label="Principal">
          {NAV.map(({ tela, nome, curto, Icone }) => (
            <button key={tela} className={`nav-btn ${telaNav === tela ? "ativo" : ""}`} onClick={() => ir({ tela, lead: null })} aria-current={telaNav === tela ? "page" : undefined}>
              <Icone />
              <span className="nav-nome">{nome}</span>
              <span className="nav-curto">{curto}</span>
              {tela === "leads" && <span className="nav-qtd fraco">{leads.length}</span>}
              {tela === "conversas" && naoLidas > 0 && <span className="nav-qtd">{naoLidas}</span>}
            </button>
          ))}
        </nav>
        <div className="side-rodape">
          <EscolherTema />
          {menuConta && (
            <div className="conta-menu" role="dialog" aria-label="Sua conta">
              <button onClick={trocarFoto}>{foto ? "Trocar foto" : "Colocar foto"}</button>
              <label htmlFor="vendedor">Seu nome</label>
              <input id="vendedor" value={vendedor} onChange={(e) => definirVendedor(e.target.value)} placeholder="Ex.: Kaua" />
              <button onClick={() => { setMenuConta(false); ir({ tela: "config" }); }}>
                <IcConfig /> Conectar WhatsApp <span className={`zap-ponto ${zap.conectado ? "ok" : ""}`} aria-label={zap.conectado ? "conectado" : "desconectado"} />
              </button>
              <button onClick={exportar}>Baixar backup</button>
              <button onClick={importar}>Restaurar backup</button>
              {!inst.instalado && (inst.podeInstalar || inst.iphone) && (
                <button onClick={() => (inst.iphone ? setPassosIphone(true) : inst.instalar())}>Instalar app</button>
              )}
              <button onClick={() => supabase.auth.signOut()}><IcSair /> Sair</button>
            </div>
          )}
          <button className="conta" onClick={() => setMenuConta((v) => !v)} aria-expanded={menuConta}>
            <span className="conta-avatar"><Avatar foto={foto} letra={letra} /></span>
            <span className="conta-nome">
              <b>{vendedor || "Seu nome"}</b>
              <small>{email}</small>
            </span>
          </button>
        </div>
      </aside>

      <header className="barra-mobile">
        {rota.tela !== "hoje" ? (
          <button className="voltar" onClick={voltar}><IcVoltar /> Voltar</button>
        ) : (
          <div className="marca mini"><img className="marca-sinal marca-img" src="/logo-m.png?v=2" alt="" aria-hidden /><b>Mindstrat</b></div>
        )}
        <span className="barra-titulo">{rota.tela !== "hoje" ? TITULO[rota.tela] : ""}</span>
        <span className="barra-acoes">
          <TrocarTema />
          <button className="sair-mobile" onClick={() => ir({ tela: "config" })} aria-label="Configurações e WhatsApp"><IcConfig /><span className={`zap-ponto ${zap.conectado ? "ok" : ""}`} /></button>
          <button className="avatar-mobile" onClick={() => setPerfil(true)} aria-label="Seu perfil"><Avatar foto={foto} letra={letra} /></button>
        </span>
      </header>

      <main className="main">
        {rota.tela !== "hoje" && (
          <button className="voltar voltar-desk" onClick={voltar}><IcVoltar /> Voltar</button>
        )}
        {carregando ? (
          <div className="carregando"><img className="carregando-logo" src="/logo-m.png?v=2" alt="" /> <span className="spinner" /> Carregando seus dados...</div>
        ) : rota.tela === "hoje" ? (
          <Hoje onAbrir={abrirFicha} onBuscar={() => ir({ tela: "buscar" })} onFunil={() => ir({ tela: "funil" })} onResultados={() => ir({ tela: "resultados" })} />
        ) : rota.tela === "leads" || rota.tela === "funil" ? (
          <Leads key={rota.tela} onAbrir={abrirFicha} onBuscar={() => ir({ tela: "buscar" })} visaoInicial={rota.tela === "funil" ? "funil" : "lista"} />
        ) : rota.tela === "buscar" ? (
          <BuscarLeads onImportados={() => ir({ tela: "hoje" })} onAbrir={abrirFicha} onConfig={() => ir({ tela: "config" })} />
        ) : rota.tela === "resultados" ? (
          <Resultados onAbrir={abrirFicha} />
        ) : rota.tela === "conversas" ? (
          <Conversas abrirChave={rota.conversa} onAbrirLead={abrirFicha} onConectar={() => ir({ tela: "config" })} />
        ) : rota.tela === "sites" ? (
          <CriarSites key={rota.lead ?? "lista"} leadInicial={rota.lead ?? null} onAbrirLead={abrirFicha} />
        ) : rota.tela === "config" ? (
          <Configuracoes onConversas={() => ir({ tela: "conversas" })} />
        ) : (
          <Central
            key={rota.lead ?? "x"}
            aba={rota.aba ?? "prontas"}
            setAba={(aba) => setRota((r) => ({ ...r, aba }))}
            leadInicial={rota.lead ?? null}
            temIA={integ.ia}
            onCadastrar={() => ir({ tela: "leads" })}
          />
        )}
      </main>

      <nav className="nav-mobile" aria-label="Principal">
        {NAV.map(({ tela, curto, Icone }) => (
          <button key={tela} className={`nm-${tela} ${telaNav === tela ? "ativo" : ""}`} onClick={() => ir({ tela, lead: null })} aria-current={telaNav === tela ? "page" : undefined}>
            <span className="nm-icone">
              <Icone />
              {tela === "conversas" && naoLidas > 0 && <i>{naoLidas}</i>}
            </span>
            <span>{curto}</span>
          </button>
        ))}
      </nav>

      {rota.ficha && (
        <FichaLead
          leadId={rota.ficha}
          onFechar={voltar}
          onMensagens={(id) => ir({ tela: "central", aba: "prontas", lead: id })}
          onCriarSite={(id) => ir({ tela: "sites", lead: id })}
        />
      )}

      {perfil && (
        <div className="perfil-fundo" onClick={() => setPerfil(false)}>
          <div className="perfil-folha" role="dialog" aria-label="Seu perfil" onClick={(e) => e.stopPropagation()}>
            <div className="perfil-cab">
              <span className="avatar-grande"><Avatar foto={foto} letra={letra} /></span>
              <div><b>{vendedor || "Seu nome"}</b><small>{email}</small></div>
            </div>
            <button className="btn prim" onClick={trocarFoto}>{foto ? "Trocar foto" : "Colocar foto"}</button>
            {foto && <button className="btn" onClick={async () => { setFoto(""); await supabase.auth.updateUser({ data: { foto: "" } }); setToast("Foto removida"); }}>Tirar foto</button>}
            <input value={vendedor} onChange={(e) => definirVendedor(e.target.value)} placeholder="Seu nome" aria-label="Seu nome" />
            <button className="btn" onClick={() => supabase.auth.signOut()}><IcSair /> Sair da conta</button>
          </div>
        </div>
      )}
      {passosIphone && <PassosIphone onFechar={() => setPassosIphone(false)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
