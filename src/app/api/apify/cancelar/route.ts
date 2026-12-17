import { NextResponse } from "next/server";
import { usuarioDaRequisicao } from "@/lib/autenticar";

export const runtime = "nodejs";

/** Cancela uma busca que ainda está rodando na Apify (para de gastar crédito). */
export async function POST(req: Request) {
  if (!(await usuarioDaRequisicao(req))) {
    return NextResponse.json({ erro: "Sua sessão expirou. Entre de novo." }, { status: 401 });
  }
  const c = (await req.json().catch(() => null)) as { runId?: string; token?: string } | null;
  const token = c?.token?.trim() || process.env.APIFY_TOKEN || "";
  if (!token || !c?.runId || !/^[A-Za-z0-9]+$/.test(c.runId)) {
    return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 });
  }
  const r = await fetch(`https://api.apify.com/v2/actor-runs/${c.runId}/abort`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  return NextResponse.json({ ok: r.ok });
}
