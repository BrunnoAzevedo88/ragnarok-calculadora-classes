// Navegação, estado e telas da calculadora (SPA, sem recarregar).
// Navegação por BOTÕES estilo menu do jogo (pedido do Brunno em 23/12/2026):
// Atributos / Habilidades / Equipamentos — cada botão abre sua tela e esconde
// as outras. O cabeçalho do personagem (seletor de classe + sprite) fica
// sempre visível. Trocar de tela ou de classe não perde estado nem a tela atual.
// Dados: data/*.json (js/dados.js) · Fórmulas: js/calculadora.js · Equipamentos: js/equipamentos.js
import { carregarBaseDeDados, mostrarErroDeCarregamento } from "./dados.js";
import { criarCalculadora, clamp, esc } from "./calculadora.js";
import { htmlEquipamentos, ligarEquipamentos, equipEfetivo, escudoBloqueado, migrarEquip } from "./equipamentos.js";
import { htmlSpriteClasse } from "./sprites.js";

const app = document.getElementById("app");

let db, calc, LINES, STAGE_META, SKILLS, STATS, TRAITS, KEY;
let estado = {};
let atual = "cavaleiro-draconiano";
let aviso = "";
let telaAtual = "atributos"; // atributos | habilidades | equipamentos
let etapaSkill = null; // aba de etapa na janela de habilidades

function padrao(stageId) {
  const t = STAGE_META[stageId].tier;
  const np = db.REGRAS.nivelPadrao;
  return {
    nivel: t >= 4 ? np.tier4 : t >= 3 ? np.tier3 : np.outros,
    attr: { FOR: 1, AGI: 1, VIT: 1, INT: 1, DES: 1, SOR: 1 },
    traits: { POD: 0, STA: 0, SAB: 0, FEI: 0, CON: 0, CRV: 0 },
    skills: {}, equip: {},
  };
}
function st(stageId) {
  if (!estado[stageId]) estado[stageId] = padrao(stageId);
  const s = estado[stageId];
  s.traits = s.traits || {}; s.skills = s.skills || {}; s.equip = s.equip || {};
  migrarEquip(s.equip); // encantamento único antigo -> Encant. 2/3/4
  return s;
}
function salvar() {
  estado._classe = atual;
  try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) {}
}

/* ===== Seletor de classes (navegação) ===== */
const sel = document.getElementById("classeSel"),
  busca = document.getElementById("busca"),
  pathEl = document.getElementById("path"),
  spriteEl = document.getElementById("charSprite"),
  avisoBar = document.getElementById("avisoBar"),
  menuBtns = document.querySelectorAll("[data-tela]");

/* ===== Navegação por botões/telas ===== */
function trocarTela(tela) {
  if (!["atributos", "habilidades", "equipamentos"].includes(tela)) return;
  telaAtual = tela;
  menuBtns.forEach((b) => b.classList.toggle("ativo", b.dataset.tela === tela));
  if (db) render();
}
menuBtns.forEach((b) => b.onclick = () => trocarTela(b.dataset.tela));

function montarSeletor(filtro) {
  const f = (filtro || "").toLowerCase();
  sel.innerHTML = "";
  LINES.forEach((l) => {
    const opts = l.path.filter((id) =>
      !f || STAGE_META[id].nome.toLowerCase().includes(f) || l.grupo.toLowerCase().includes(f));
    if (!opts.length) return;
    const g = document.createElement("optgroup");
    g.label = l.grupo + " — " + STAGE_META[l.path[l.path.length - 1]].nome;
    opts.forEach((id) => {
      const o = document.createElement("option");
      o.value = id;
      o.textContent = STAGE_META[id].nome + (id === l.path[l.path.length - 1] ? " ★" : "");
      if (id === atual) o.selected = true;
      g.appendChild(o);
    });
    sel.appendChild(g);
  });
  if (!sel.options.length) {
    const o = document.createElement("option");
    o.textContent = "Nenhuma classe encontrada";
    sel.appendChild(o);
  }
}

/* ===== Render ===== */
function botoesAttr(tipo, k, v, cap) {
  return `<button class="ctl" data-${tipo}="${k}" data-d="-10">−10</button><button class="ctl" data-${tipo}="${k}" data-d="-1">−</button>
<input type="number" min="${tipo === "attr" ? 1 : 0}" max="${cap}" value="${v}" data-${tipo}-input="${k}">
<button class="ctl" data-${tipo}="${k}" data-d="1">+</button><button class="ctl" data-${tipo}="${k}" data-d="10">+10</button>`;
}

function render() {
  montarSeletor(busca.value);
  const meta = STAGE_META[atual], s = st(atual),
    cap = calc.capAttr(atual), capNv = calc.capNivel(atual);
  pathEl.innerHTML = calc.etapasDe(atual)
    .map((id) => `<span class="${id === atual ? "on" : ""}">${STAGE_META[id].nome}</span>`)
    .join("<i>→</i>");
  spriteEl.innerHTML = htmlSpriteClasse(db, meta);
  avisoBar.innerHTML = aviso ? `<div class="alert show">⚠️ ${esc(aviso)}</div>` : "";
  const disp = calc.pontosDisponiveis(s.nivel, calc.ehTrans(atual));
  const gasto = STATS.reduce((t, k) => t + calc.custoAtributo(s.attr[k]), 0),
    resta = disp - gasto, over = resta < 0;
  // Bônus dos equipamentos (data/bonus.json): base continua valendo para
  // pontos/tetos; o bônus só soma na exibição e nos resultados.
  // Arma de duas mãos ocupa arma + escudo: escudo de build antiga com
  // conflito não conta bônus (equipEfetivo), sem apagar a build.
  const equipConta = equipEfetivo(db, s.equip);
  const bonus = calc.somarBonus(equipConta, db.BONUS, { nivel: s.nivel, attrBase: s.attr });
  const temEquip = Object.values(equipConta).some((e) => e && (e.nome || e.carta
    || e.encantamento || (Array.isArray(e.encantamentos) && e.encantamentos.some(Boolean))));
  const sinal = (v) => (v > 0 ? ` <span class="bonus-eq">+${v}</span>` : v < 0 ? ` <span class="bonus-eq neg">${v}</span>` : "");
  let h = "";
  if (telaAtual === "atributos") {
  h += `<div class="janela"><div class="titulo"><span>📊 Atributos — ${meta.nome}</span></div><div class="corpo">
 <div class="meta">Classe ${meta.tier}${calc.ehTrans(atual) ? " · linha transclasse" : " · classe expandida"} · teto de atributo ${cap} · nível máximo ${capNv}</div>
 <div class="row"><div class="grow"><div class="name">Nível base</div><div class="hint">Recalcula pontos de atributo${meta.tier >= 4 ? " e de talento" : ""}</div></div>
 <button class="ctl" data-nivel="-1">−</button><input type="number" min="1" max="${capNv}" value="${s.nivel}" data-nivel-input style="width:76px"><button class="ctl" data-nivel="1">+</button></div>
 <div class="pts"><span class="pill">Pontos disponíveis <b>${disp}</b></span><span class="pill">Gastos <b>${gasto}</b></span>
 <span class="pill ${over ? "over" : ""}">Restantes <b>${resta}</b></span></div>
 ${over ? `<div class="alert show">⚠️ Você passou ${-resta} pontos do disponível para o nível ${s.nivel}.</div>` : ""}`;
  h += `<div class="attrgrid">`;
  STATS.forEach((k) => {
    h += `<div class="row"><div class="grow"><div class="name">${k} ${s.attr[k]}${sinal(bonus.attr[k])}</div><div class="hint">custo ${calc.custoAtributo(s.attr[k])} · teto ${cap}${bonus.attr[k] ? " · verde = bônus de equipamento" : ""}</div></div>${botoesAttr("attr", k, s.attr[k], cap)}</div>`;
  });
  h += `</div>`;
  if (meta.tier >= 4) {
    const td = calc.pontosTalento(s.nivel),
      tg = TRAITS.reduce((t, [k]) => t + (s.traits[k] || 0), 0), tr = td - tg;
    h += `<div class="stage"><h3>Talentos (classe 4)</h3>
  <div class="pts"><span class="pill">Pontos de talento <b>${td}</b></span><span class="pill">Gastos <b>${tg}</b></span>
  <span class="pill ${tr < 0 ? "over" : ""}">Restantes <b>${tr}</b></span></div>
  ${tr < 0 ? `<div class="alert show">⚠️ Talentos acima do disponível no nível ${s.nivel} (7 ao virar classe 4, +3/nível após 200, +4 a cada 5 níveis).</div>` : ""}`;
    h += `<div class="attrgrid">`;
    TRAITS.forEach(([k, nome]) => {
      h += `<div class="row"><div class="grow"><div class="name">${k} — ${nome} ${s.traits[k] || 0}${sinal(bonus.talentos[k])}</div><div class="hint">1 pt/ponto · teto 100${bonus.talentos[k] ? " · verde = bônus de equipamento" : ""}</div></div>${botoesAttr("trait", k, s.traits[k] || 0, 100)}</div>`;
    });
    h += `</div></div>`;
  }
  h += `<div class="actions"><button data-act="resetAttr">Resetar atributos${meta.tier >= 4 ? "/talentos" : ""}</button></div></div></div>`;
  const tituloResultados = temEquip
    ? "Resultados estimados (status + equipamentos)"
    : "Resultados estimados (só status — nenhum equipamento)";
  h += `<div class="janela"><div class="titulo"><span>${tituloResultados}</span></div><div class="corpo">`;
  if (db.BONUS_ERRO) {
    h += `<div class="alert show">⚠️ Não consegui carregar data/bonus.json (${esc(db.BONUS_ERRO)}): os resultados estão sem bônus de equipamento.</div>`;
  }
  if (escudoBloqueado(db, s) && s.equip.escudo && s.equip.escudo.nome) {
    h += `<div class="meta">🔒 Escudo não conta: a arma de duas mãos ocupa os slots de arma e escudo.</div>`;
  }
  if (bonus.conjuntos.length) {
    h += `<div class="meta">🧩 Conjuntos ativos: ${bonus.conjuntos.map(esc).join(" · ")}</div>`;
  }
  h += `<div class="grid">` +
    calc.derivados(atual, s, temEquip ? bonus : undefined).map(([k, v]) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`).join("") +
    `</div>`;
  if (bonus.naoCadastrados.length) {
    h += `<div class="hint bonus-aviso">Sem bônus cadastrado na base (somando 0): ${bonus.naoCadastrados.map((n) => esc(n.nome)).join(" · ")}</div>`;
  }
  if (bonus.notas.length) {
    h += `<div class="hint bonus-aviso">Não somado nos resultados: ${[...new Set(bonus.notas)].map(esc).join(" · ")}</div>`;
  }
  h += `</div></div>`;
  }
  /* Tela Equipamentos (js/equipamentos.js) */
  if (telaAtual === "equipamentos") {
    h += htmlEquipamentos(db, meta, s);
  }
  /* Tela Habilidades */
  if (telaAtual === "habilidades") {
  h += `<div class="janela"><div class="titulo"><span>✨ Habilidades — ${meta.nome}</span></div><div class="corpo">`;
  const mapa = calc.skillMap(atual);
  const etapas = calc.etapasDe(atual).filter((id) => SKILLS[id]);
  if (!etapas.includes(etapaSkill)) etapaSkill = etapas[etapas.length - 1];
  h += `<div class="etapatabs">` + etapas.map((id) => {
    const e = SKILLS[id], g = calc.gastosEtapa(id, s);
    return `<button type="button" data-etapa="${id}" class="${id === etapaSkill ? "ativo" : ""}">${STAGE_META[id].nome} ${g}/${e.pontos}</button>`;
  }).join("") + `</div>`;
  {
    const stageId = etapaSkill, e = SKILLS[stageId];
    const g = calc.gastosEtapa(stageId, s), r = e.pontos - g;
    h += `<div class="pts"><span class="pill">Gastos <b>${g}/${e.pontos}</b></span><span class="pill ${r < 0 ? "over" : ""}">Restantes <b>${r}</b></span></div>
    <div class="skillscroll"><div class="skillgrid">`;
    e.skills.forEach((sk) => {
      const [id, nome, max, req, icone] = sk, v = s.skills[id] || 0;
      const reqTxt = req && req.length
        ? "requer " + req.map(([rid, l]) => ((mapa[rid] || {}).name || rid) + " " + l).join(", ")
        : "sem pré-requisito";
      const icoUrl = icone ? (/^https?:\/\//.test(icone) ? icone : db.REGRAS.spriteBaseUrl + encodeURIComponent(icone)) : "";
      const icoHtml = icoUrl
        ? `<span class="sk-ico"><img src="${icoUrl}" alt="" loading="lazy" onerror="this.outerHTML='<span class=\'ph\'>${esc(nome[0])}</span>'"></span>`
        : `<span class="sk-ico"><span class="ph">${esc(nome[0])}</span></span>`;
      h += `<div class="skillcell ${v > 0 ? "tem" : ""}" title="${esc(nome)} — ${esc(reqTxt)}">${icoHtml}<div class="grow"><div class="name">${nome}</div><div class="hint">${reqTxt}</div></div>
   <button class="ctl" data-skill="${id}" data-d="-1" ${v <= 0 ? "disabled" : ""}>−</button>
   <span class="max"><b>${v}</b>/${max}</span>
   <button class="ctl" data-skill="${id}" data-d="1" ${v >= max ? "disabled" : ""}>+</button></div>`;
    });
    h += `</div></div>`;
  }
  h += `<div class="actions"><button data-act="resetSkills" class="warn">Resetar skills</button></div></div></div>`;
  }
  app.innerHTML = h;
  app.querySelectorAll("[data-attr]").forEach((b) => b.onclick = () => {
    const k = b.dataset.attr;
    s.attr[k] = clamp(s.attr[k] + +b.dataset.d, 1, cap); aviso = ""; salvar(); render();
  });
  app.querySelectorAll("[data-attr-input]").forEach((i) => i.onchange = () => {
    s.attr[i.dataset.attrInput] = clamp(i.value, 1, cap); salvar(); render();
  });
  app.querySelectorAll("[data-trait]").forEach((b) => b.onclick = () => {
    const k = b.dataset.trait;
    s.traits[k] = clamp((s.traits[k] || 0) + +b.dataset.d, 0, 100); aviso = ""; salvar(); render();
  });
  app.querySelectorAll("[data-trait-input]").forEach((i) => i.onchange = () => {
    s.traits[i.dataset.traitInput] = clamp(i.value, 0, 100); salvar(); render();
  });
  app.querySelectorAll("[data-nivel]").forEach((b) => b.onclick = () => {
    s.nivel = clamp(s.nivel + +b.dataset.nivel, 1, capNv); salvar(); render();
  });
  const ni = app.querySelector("[data-nivel-input]");
  if (ni) ni.onchange = () => { s.nivel = clamp(ni.value, 1, capNv); salvar(); render(); };
  app.querySelectorAll("[data-etapa]").forEach((b) => b.onclick = () => { etapaSkill = b.dataset.etapa; render(); });
  app.querySelectorAll("[data-skill]").forEach((b) => b.onclick = () => mexerSkill(s, b.dataset.skill, +b.dataset.d));
  ligarEquipamentos(app, s, salvar, db);
  app.querySelectorAll("[data-act]").forEach((b) => b.onclick = () => {
    if (b.dataset.act === "resetAttr") { STATS.forEach((k) => s.attr[k] = 1); TRAITS.forEach(([k]) => s.traits[k] = 0); }
    if (b.dataset.act === "resetSkills") s.skills = {};
    if (b.dataset.act === "resetEquip") s.equip = {};
    aviso = ""; salvar(); render();
  });
}

function mexerSkill(s, id, d) {
  const mapa = calc.skillMap(atual), sk = mapa[id];
  if (!sk) return;
  const v = s.skills[id] || 0;
  aviso = "";
  if (d > 0) {
    for (const [rid, l] of sk.req) {
      if ((s.skills[rid] || 0) < l) {
        aviso = `${sk.name} requer ${(mapa[rid] || {}).name || rid} nível ${l} (você tem ${s.skills[rid] || 0}).`;
        render(); return;
      }
    }
    const e = SKILLS[sk.etapa];
    if (calc.gastosEtapa(sk.etapa, s) >= e.pontos) {
      aviso = `Sem pontos restantes em ${STAGE_META[sk.etapa].nome} (${e.pontos} no total).`;
      render(); return;
    }
    s.skills[id] = Math.min(sk.max, v + 1);
  } else {
    const novo = Math.max(0, v - 1);
    for (const outro of Object.values(mapa)) {
      if ((s.skills[outro.id] || 0) > 0) {
        for (const [rid, l] of outro.req) {
          if (rid === id && novo < l) {
            aviso = `Não dá para baixar ${sk.name}: ${outro.name} requer nível ${l}. Baixe ${outro.name} primeiro.`;
            render(); return;
          }
        }
      }
    }
    s.skills[id] = novo;
    if (!novo) delete s.skills[id];
  }
  salvar(); render();
}

/* ===== Início: carrega a base de dados e só então monta a tela ===== */
async function iniciar() {
  try {
    db = await carregarBaseDeDados();
  } catch (erro) {
    mostrarErroDeCarregamento(app, erro);
    return;
  }
  ({ LINES, STAGE_META, SKILLS, STATS, TRAITS } = db);
  KEY = db.REGRAS.localStorageKey;
  calc = criarCalculadora(db);
  try { estado = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { estado = {}; }
  atual = estado._classe && STAGE_META[estado._classe] ? estado._classe : "cavaleiro-draconiano";
  busca.oninput = () => montarSeletor(busca.value);
  sel.onchange = () => {
    if (STAGE_META[sel.value]) { atual = sel.value; aviso = ""; salvar(); render(); }
  };
  render();
}

iniciar();
