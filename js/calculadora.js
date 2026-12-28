// Fórmulas e pontos da calculadora.
// Os valores ajustáveis (pontos iniciais, tetos, talentos) vêm de data/regras.json;
// aqui ficam só as contas. Fontes: bROWiki "Atributos" e "Talentos".

export const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a));
export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));

// ===== Bônus de equipamentos (data/bonus.json) =====
// Schema e convenções documentados no _meta do bonus.json. Resumo:
// percentuais são números; conjVariavelPct/posConjPct negativos = redução;
// porRefinoCada = aplica floor(refino/cada) vezes; encantamento usa o
// refino do slot; conjunto aplica uma vez com todas as peças equipadas.
const CHAVES_BONUS = ["atq", "atqPct", "atqm", "atqmPct", "def", "defm", "hp", "hpPct",
  "sp", "spPct", "precisao", "esquiva", "critico", "aspd", "aspdPct",
  "conjVariavelPct", "conjFixaSeg", "posConjPct", "danoFisicoPct", "danoMagicoPct"];
const ATTRS_BONUS = ["FOR", "AGI", "VIT", "INT", "DES", "SOR"];
const TALENTOS_BONUS = ["POD", "STA", "SAB", "FEI", "CON", "CRV"];

export function bonusVazio() {
  const t = { attr: {}, talentos: {}, resistencia: {}, notas: [], conjuntos: [], naoCadastrados: [] };
  ATTRS_BONUS.forEach((k) => { t.attr[k] = 0; });
  TALENTOS_BONUS.forEach((k) => { t.talentos[k] = 0; });
  CHAVES_BONUS.forEach((k) => { t[k] = 0; });
  return t;
}

function somarParcial(total, parcial, vezes = 1) {
  if (!parcial || !vezes) return;
  CHAVES_BONUS.forEach((k) => { if (parcial[k]) total[k] += parcial[k] * vezes; });
  ATTRS_BONUS.forEach((k) => { if (parcial.attr && parcial.attr[k]) total.attr[k] += parcial.attr[k] * vezes; });
  TALENTOS_BONUS.forEach((k) => { if (parcial.talentos && parcial.talentos[k]) total.talentos[k] += parcial.talentos[k] * vezes; });
  if (parcial.resistencia) {
    Object.entries(parcial.resistencia).forEach(([prop, v]) => {
      total.resistencia[prop] = (total.resistencia[prop] || 0) + v * vezes;
    });
  }
  if (parcial.nota) total.notas.push(parcial.nota);
}

// Aplica uma entrada do bonus.json (item, carta ou encantamento) ao total,
// considerando refino do slot, nível base e atributos base.
function aplicarBonus(total, entrada, ctx) {
  if (!entrada) return;
  somarParcial(total, entrada);
  if (entrada.porRefino) {
    const cada = entrada.porRefinoCada || 1;
    somarParcial(total, entrada.porRefino, Math.floor(ctx.refino / cada));
  }
  if (entrada.refinoMinimo) {
    Object.entries(entrada.refinoMinimo).forEach(([min, parcial]) => {
      if (ctx.refino >= +String(min).replace("+", "")) somarParcial(total, parcial);
    });
  }
  if (entrada.porNivel) {
    const p = entrada.porNivel;
    const vezes = Math.floor(Math.min(ctx.nivel, p.ate || ctx.nivel) / (p.cada || 1));
    somarParcial(total, p.bonus, vezes);
  }
  if (entrada.nivelMinimo) {
    Object.entries(entrada.nivelMinimo).forEach(([min, parcial]) => {
      if (ctx.nivel >= +min) somarParcial(total, parcial);
    });
  }
  if (entrada.porAtributoBase) {
    Object.entries(entrada.porAtributoBase).forEach(([attr, regra]) => {
      const vezes = Math.floor((ctx.attrBase[attr] || 0) / (regra.cada || 1));
      somarParcial(total, regra.bonus, vezes);
    });
  }
  if (entrada.atributoBaseMinimo) {
    Object.entries(entrada.atributoBaseMinimo).forEach(([attr, marcos]) => {
      Object.entries(marcos).forEach(([min, parcial]) => {
        if ((ctx.attrBase[attr] || 0) >= +min) somarParcial(total, parcial);
      });
    });
  }
}

// Encantamentos de um slot equipado, sempre como lista de 3 posições
// (Encant. 2, 3 e 4 — o slot 1 é a carta, como no jogo/simulador).
// Builds antigas tinham um único campo "encantamento": ele migra para a
// primeira posição livre (Encant. 2) sem perder nada e sem contar em dobro
// se o mesmo nome já estiver na lista nova.
export function listaEncantamentos(e) {
  const lista = ["", "", ""];
  if (!e) return lista;
  if (Array.isArray(e.encantamentos)) {
    e.encantamentos.slice(0, 3).forEach((nome, i) => { lista[i] = nome || ""; });
  }
  if (e.encantamento && !lista.includes(e.encantamento)) {
    const livre = lista.indexOf("");
    if (livre >= 0) lista[livre] = e.encantamento;
  }
  return lista;
}

// Soma os bônus de tudo que está equipado: item + carta + encantamentos
// (Encant. 2/3/4) de cada slot (com o refino do slot) + conjuntos completos.
// equip: estado salvo {slotId: {nome, refino, carta, encantamentos, img}}
// (formato antigo com "encantamento" único continua aceito via migração)
// bonusDb: db.BONUS ({equipamentos, cartas, encantamentos} por nome exato)
// contexto: {nivel, attrBase} — nível e atributos BASE (sem bônus).
// Retorna o total (ver bonusVazio) + naoCadastrados: [{slot, tipo, nome}]
// com o que está equipado mas não tem bônus na base (soma 0).
export function somarBonus(equip, bonusDb, contexto = {}) {
  const total = bonusVazio();
  const base = bonusDb || {};
  const nivel = contexto.nivel || 1;
  const attrBase = contexto.attrBase || {};
  const equipados = new Set();
  const conjuntosVistos = new Set();

  Object.entries(equip || {}).forEach(([slot, e]) => {
    if (!e) return;
    const refino = Math.max(0, Math.min(20, +e.refino || 0));
    const ctx = { refino, nivel, attrBase };
    const partes = [
      ["equipamento", e.nome, (base.equipamentos || {})[e.nome]],
      ["carta", e.carta, (base.cartas || {})[e.carta]],
      // Todos os encantamentos do slot somam, cada um uma vez só.
      ...listaEncantamentos(e).map((nome) =>
        ["encantamento", nome, (base.encantamentos || {})[nome]]),
    ];
    partes.forEach(([tipo, nome, entrada]) => {
      if (!nome) return;
      if (tipo === "equipamento") equipados.add(nome);
      if (!entrada) {
        total.naoCadastrados.push({ slot, tipo, nome });
        return;
      }
      aplicarBonus(total, entrada, ctx);
    });
  });

  // Conjuntos: definidos numa das peças; aplica uma vez se todas equipadas.
  equipados.forEach((nome) => {
    const entrada = (base.equipamentos || {})[nome];
    if (!entrada || !entrada.conjunto) return;
    const lista = Array.isArray(entrada.conjunto) ? entrada.conjunto : [entrada.conjunto];
    lista.forEach((c) => {
      const chave = [...c.pecas].sort().join("|") + "#" + (c.nome || "");
      if (conjuntosVistos.has(chave)) return;
      if (c.pecas.every((p) => equipados.has(p))) {
        conjuntosVistos.add(chave);
        total.conjuntos.push(c.nome || c.pecas.join(" + "));
        somarParcial(total, c.bonus);
      }
    });
  });

  return total;
}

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
  // Resultados estimados. Sem o 3º argumento: só status (comportamento
  // antigo, sem equipamentos). Com `bonus` (total de somarBonus): atributos
  // e talentos efetivos = base + bônus de equipamento (a base continua
  // valendo para pontos/tetos) e os resultados incorporam fixos e %.
  function derivados(stageId, s, bonus) {
    const m = STAGE_META[stageId], nv = s.nivel;
    const b = bonus || null;
    const a = {}, tr = {};
    ATTRS_BONUS.forEach((k) => { a[k] = (s.attr[k] || 0) + (b ? b.attr[k] || 0 : 0); });
    TALENTOS_BONUS.forEach((k) => { tr[k] = (s.traits[k] || 0) + (b ? b.talentos[k] || 0 : 0); });
    const pod = tr.POD || 0, fei = tr.FEI || 0, con = tr.CON || 0,
      crv = tr.CRV || 0, sta = tr.STA || 0, sab = tr.SAB || 0;
    let atkM = a.FOR + Math.floor(a.DES / 5) + Math.floor(a.SOR / 3) + Math.floor(nv / 4) + pod * 5;
    let atkR = a.DES + Math.floor(a.FOR / 5) + Math.floor(a.SOR / 3) + Math.floor(nv / 4) + pod * 5;
    let matk = a.INT + Math.floor(a.INT / 2) + Math.floor(a.DES / 5) + Math.floor(a.SOR / 3) + Math.floor(nv / 4) + fei * 5;
    let hit = 175 + nv + a.DES + Math.floor(a.SOR / 3) + con * 2 + crv * 2;
    let flee = 100 + nv + a.AGI + Math.floor(a.SOR / 5) + con * 2;
    let crit = 1 + a.SOR * 0.3 + nv / 100;
    let aspd = m.aspd + Math.sqrt(a.AGI * a.AGI / 2 + a.DES * a.DES / 8) / 4;
    // Redução de conjuração variável: status (DES/INT) combinada com a de
    // equipamentos (multiplicativa, como no jogo).
    let castRestante = Math.sqrt(Math.max(0, (530 - (a.DES * 2 + a.INT)) / 530));
    let hp = (100 + nv * 18) * (1 + a.VIT / 100) * m.hp;
    let sp = (50 + nv * 4 + a.INT * 2) * (1 + a.INT / 100) * m.sp;
    if (b) {
      atkM = Math.round((atkM + b.atq) * (1 + b.atqPct / 100));
      atkR = Math.round((atkR + b.atq) * (1 + b.atqPct / 100));
      matk = Math.round((matk + b.atqm) * (1 + b.atqmPct / 100));
      hit += b.precisao;
      flee += b.esquiva;
      crit += b.critico;
      aspd = aspd * (1 + b.aspdPct / 100) + b.aspd;
      castRestante *= Math.max(0, 1 + b.conjVariavelPct / 100);
      hp = Math.round((hp + b.hp) * (1 + b.hpPct / 100));
      sp = Math.round((sp + b.sp) * (1 + b.spPct / 100));
    } else {
      hp = Math.round(hp); sp = Math.round(sp);
    }
    aspd = Math.min(193, aspd);
    const cast = Math.min(100, (1 - castRestante) * 100);
    const rotulo = b ? " (c/ equip.)" : "";
    const out = [[`ATQ${b ? "" : " status"} (corpo a corpo)${rotulo}`, atkM],
      [`ATQ${b ? "" : " status"} (à distância)${rotulo}`, atkR],
      [`ATQM${b ? "" : " de status"}${rotulo}`, matk],
      ["Precisão" + rotulo, hit], ["Esquiva" + rotulo, flee],
      ["Crítico" + rotulo, crit.toFixed(1)], ["ASPD estimada" + rotulo, aspd.toFixed(1)],
      ["Redução conj. variável" + rotulo, cast.toFixed(1) + "%"],
      ["HP estimado" + rotulo, hp.toLocaleString("pt-BR")],
      ["SP estimado" + rotulo, sp.toLocaleString("pt-BR")]];
    if (b) {
      // Linhas só de equipamento (DEF/DEFM aqui são as dos itens; a defesa
      // suave de VIT/INT não é estimada para não inventar fórmula).
      out.push(["DEF de equipamentos", b.def], ["DEFM de equipamentos", b.defm]);
      if (b.conjFixaSeg) out.push(["Conj. fixa (equip.)", (b.conjFixaSeg > 0 ? "+" : "") + b.conjFixaSeg.toFixed(1).replace(".", ",") + "s"]);
      if (b.posConjPct) out.push(["Pós-conjuração (equip.)", b.posConjPct + "%"]);
      if (b.danoFisicoPct) out.push(["Dano físico (equip.)", "+" + b.danoFisicoPct + "%"]);
      if (b.danoMagicoPct) out.push(["Dano mágico (equip.)", "+" + b.danoMagicoPct + "%"]);
      Object.entries(b.resistencia).forEach(([prop, v]) => {
        if (v) out.push([`Resistência ${prop} (equip.)`, "+" + v + "%"]);
      });
    }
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
    pontosDisponiveis, custoAtributo, pontosTalento, derivados, somarBonus,
    skillMap, gastosEtapa,
  };
}
