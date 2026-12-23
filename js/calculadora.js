// Fórmulas e pontos da calculadora.
// Os valores ajustáveis (pontos iniciais, tetos, talentos) vêm de data/regras.json;
// aqui ficam só as contas. Fontes: bROWiki "Atributos" e "Talentos".

export const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a));
export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

export function criarCalculadora(db) {
  const { LINES, STAGE_META, SKILLS, REGRAS } = db;

  function linhaDe(stageId) {
    return LINES.find((l) => l.path.includes(stageId));
  }
  function etapasDe(stageId) {
    const l = linhaDe(stageId);
    return l.path.slice(0, l.path.indexOf(stageId) + 1);
  }
  function ehTrans(stageId) {
    return !linhaDe(stageId).grupo.startsWith("Expandida");
  }
  function capAttr(stageId) {
    return STAGE_META[stageId].tier >= 3
      ? REGRAS.tetoAtributo.tier3OuMais
      : REGRAS.tetoAtributo.ateTier2;
  }
  function capNivel(stageId) {
    const t = STAGE_META[stageId].tier;
    return t >= 4 ? REGRAS.nivelMaximo.tier4
      : t >= 3 ? REGRAS.nivelMaximo.tier3
      : REGRAS.nivelMaximo.tier1e2;
  }
  function pontosDisponiveis(nivel, trans) {
    let t = trans ? REGRAS.pontosIniciais.transclasse : REGRAS.pontosIniciais.expandida;
    const n = Math.min(nivel, 200);
    for (let x = 1; x < n; x++) {
      t += x < 99 ? Math.floor(x / 5) + 3
        : x < 150 ? Math.floor(x / 10) + 13
        : Math.floor((x - 150) / 7) + 28;
    }
    return t;
  }
  function custoAtributo(v) {
    let t = 0;
    for (let n = 1; n < v; n++) {
      t += n < 100 ? 2 + Math.floor((n - 1) / 10) : 16 + 4 * Math.floor((n - 100) / 5);
    }
    return t;
  }
  function pontosTalento(nivel) {
    const r = REGRAS.talentosRegras;
    if (nivel < 200) return 0;
    let t = r.pontosAoVirarClasse4;
    for (let x = 201; x <= nivel; x++) {
      t += r.pontosPorNivelApos200 + (x % 5 === 0 ? r.bonusACada5Niveis : 0);
    }
    return t;
  }
  // Resultados estimados só de status (sem equipamentos/buffs) — avisado na tela.
  function derivados(stageId, s) {
    const m = STAGE_META[stageId], a = s.attr, tr = s.traits, nv = s.nivel;
    const pod = tr.POD || 0, fei = tr.FEI || 0, con = tr.CON || 0,
      crv = tr.CRV || 0, sta = tr.STA || 0, sab = tr.SAB || 0;
    const atkM = a.FOR + Math.floor(a.DES / 5) + Math.floor(a.SOR / 3) + Math.floor(nv / 4) + pod * 5;
    const atkR = a.DES + Math.floor(a.FOR / 5) + Math.floor(a.SOR / 3) + Math.floor(nv / 4) + pod * 5;
    const matk = a.INT + Math.floor(a.INT / 2) + Math.floor(a.DES / 5) + Math.floor(a.SOR / 3) + Math.floor(nv / 4) + fei * 5;
    const hit = 175 + nv + a.DES + Math.floor(a.SOR / 3) + con * 2 + crv * 2;
    const flee = 100 + nv + a.AGI + Math.floor(a.SOR / 5) + con * 2;
    const crit = 1 + a.SOR * 0.3 + nv / 100;
    const aspd = Math.min(193, m.aspd + Math.sqrt(a.AGI * a.AGI / 2 + a.DES * a.DES / 8) / 4);
    const cast = Math.min(100, (1 - Math.sqrt(Math.max(0, (530 - (a.DES * 2 + a.INT)) / 530))) * 100);
    const hp = Math.round((100 + nv * 18) * (1 + a.VIT / 100) * m.hp);
    const sp = Math.round((50 + nv * 4 + a.INT * 2) * (1 + a.INT / 100) * m.sp);
    const out = [["ATQ status (corpo a corpo)", atkM], ["ATQ status (à distância)", atkR], ["ATQM de status", matk],
      ["Precisão", hit], ["Esquiva", flee], ["Crítico", crit.toFixed(1)], ["ASPD estimada", aspd.toFixed(1)],
      ["Redução conj. variável", cast.toFixed(1) + "%"], ["HP estimado", hp.toLocaleString("pt-BR")], ["SP estimado", sp.toLocaleString("pt-BR")]];
    if (m.tier >= 4) {
      out.push(["P.ATQ (talentos)", Math.floor(pod / 3) + Math.floor(con / 5)],
        ["S.ATQM (talentos)", Math.floor(fei / 3) + Math.floor(con / 5)],
        ["TEN (talentos)", sta + Math.floor(sta / 3) * 5],
        ["TENM (talentos)", sab + Math.floor(sab / 3) * 5],
        ["C.Mais / T.CRIT", crv + " / +" + Math.floor(crv / 3)]);
    }
    return out;
  }
  function skillMap(stageId) {
    const m = {};
    etapasDe(stageId).forEach((id) => {
      const e = SKILLS[id];
      if (e) e.skills.forEach((sk) => {
        m[sk[0]] = { id: sk[0], name: sk[1], max: sk[2], req: sk[3] || [], icone: sk[4] || "", etapa: id };
      });
    });
    return m;
  }
  function gastosEtapa(stageId, s) {
    const e = SKILLS[stageId];
    if (!e) return 0;
    return e.skills.reduce((t, sk) => t + (s.skills[sk[0]] || 0), 0);
  }

  return {
    linhaDe, etapasDe, ehTrans, capAttr, capNivel,
    pontosDisponiveis, custoAtributo, pontosTalento, derivados,
    skillMap, gastosEtapa,
  };
}
