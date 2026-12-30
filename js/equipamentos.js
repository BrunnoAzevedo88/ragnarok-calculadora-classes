// Janela de equipamentos estilo jogo, nas posições da janela do Ragnarok
// (print do Brunno em 28/12/2026):
//   Coluna esquerda: Topo, Baixo, Arma, Capa, Acessório 1
//   Coluna direita:  Meio, Armadura, Escudo, Calçado, Acessório 2
//   Centro: sprite grande da classe, nome e nível embaixo.
// Cada linha mostra ícone/sprite do item + nome com refino e chips discretos
// estilo simulador (print do Brunno do simulador.latam-tools.com.br em
// 28/12/2026): refino, Carta, Encant. 2, Encant. 3 e Encant. 4 — o slot 1
// é a carta, como no jogo. Clicar num slot abre a janelinha de
// busca/seleção da base (data/itens-equipamentos.json, data/cartas.json,
// data/encantamentos.json): digitar parte do nome filtra; clicar seleciona.
// Texto livre continua valendo como reserva.
// Aba Título: desconsiderada pelo Brunno. Aba Especial (itens visuais):
// plano futuro, não exibida nesta versão — só a parte Equip.
// Bônus: somados na tela de Atributos a partir de data/bonus.json
// (js/calculadora.js: somarBonus). Aqui, item/carta/encantamento sem bônus
// cadastrado ganha um aviso discreto no slot e no editor.
// Arma de duas mãos (campo "maos": 2 na base) ocupa Arma + Escudo, igual ao
// jogo (decisão do Brunno em 28/12/2026): o slot Escudo repete o mesmo
// equipamento (sprite, nome e refino), fica não editável, limpa o escudo
// equipado ao equipar e bônus nenhum conta em dobro. Dual wield
// (Sicário/Renegada) fica para depois.
// Seleção (30/12/2026, pedido do Brunno): clicar num slot abre uma janela
// de seleção separada (modal estilo jogo, rolagem só dentro da lista —
// nada cortado pela tela), já filtrada pelo slot (armadura só armadura,
// acessório só acessório...; arma filtra uma/duas mãos e tipo). Passar o
// mouse (ou tocar no ⓘ no celular) mostra tooltip flutuante com os
// efeitos/atributos/bônus do item (data/bonus.json), sem janela extra.
// O mesmo tooltip serve para carta e encantamento.
import { clamp, esc, listaEncantamentos } from "./calculadora.js";
import { htmlSpriteClasse } from "./sprites.js";

export const POSICOES = {
  esquerda: ["topo", "baixo", "arma", "capa", "acessorio1"],
  direita: ["meio", "armadura", "escudo", "calcado", "acessorio2"],
};

const ROTULOS = {
  topo: "Topo", meio: "Meio", baixo: "Baixo", armadura: "Armadura",
  arma: "Arma", escudo: "Escudo", capa: "Capa", calcado: "Calçado",
  acessorio1: "Acessório 1", acessorio2: "Acessório 2",
};

export function normalizar(txt) {
  return String(txt || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Filtra itens da base por nome parcial (sem acento/caixa). Itens que começam
// com o termo vêm primeiro. Retorna no máximo `limite` resultados.
export function filtrarItens(itens, termo, limite = 30) {
  const t = normalizar(termo).trim();
  const lista = (itens || []).filter((i) => i && i.nome);
  if (!t) return lista.slice(0, limite);
  const comeca = [], contem = [];
  for (const i of lista) {
    const n = normalizar(i.nome);
    if (n.startsWith(t)) comeca.push(i);
    else if (n.includes(t) || normalizar(i.alias).includes(t)) contem.push(i);
  }
  return comeca.concat(contem).slice(0, limite);
}

function imgItem(item, classe) {
  if (!item || !item.img) return `<span class="${classe} ph">?</span>`;
  return `<span class="${classe}"><img src="${esc(item.img)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('ph');this.parentNode.textContent='?'"></span>`;
}

function itemSelecionado(db, id, e) {
  if (!e || !e.nome) return null;
  return db.itensDoSlot(id).find((i) => i.nome === e.nome) || (e.img ? { nome: e.nome, img: e.img } : null);
}

// Mãos da arma pelo nome exato na base (1, 2 ou null se fora da base).
export function maosDaArma(db, nome) {
  if (!db || !nome) return null;
  const item = db.itensDoSlot("arma").find((i) => i.nome === nome);
  return item && (item.maos === 1 || item.maos === 2) ? item.maos : null;
}

export function escudoBloqueado(db, s) {
  return maosDaArma(db, s && s.equip && s.equip.arma && s.equip.arma.nome) === 2;
}

// Equipamentos que contam de verdade: com arma de duas mãos, o escudo
// (build antiga salva com conflito) não conta bônus nem conjunto.
export function equipEfetivo(db, equip) {
  const copia = { ...(equip || {}) };
  if (maosDaArma(db, copia.arma && copia.arma.nome) === 2) delete copia.escudo;
  return copia;
}

// Migração do estado salvo: encantamento único antigo ("encantamento")
// vira a lista nova de 3 posições ("encantamentos": Encant. 2/3/4), na
// primeira posição livre, sem perder nada. Mesma chave de localStorage;
// o campo antigo é removido para nunca contar em dobro.
export function migrarEquip(equip) {
  Object.values(equip || {}).forEach((e) => {
    if (!e || typeof e !== "object") return;
    if (e.encantamento || Array.isArray(e.encantamentos)) {
      e.encantamentos = listaEncantamentos(e);
      delete e.encantamento;
    }
    // Nome traduzido em 30/12/2026: build salva com o nome antigo do
    // automódulo continua valendo, exibindo o nome em português.
    if (Array.isArray(e.encantamentos)) {
      e.encantamentos = e.encantamentos.map((n) => (n === "H-Neutral" ? "H-Neutro" : n));
    }
  });
  return equip;
}

// Sistema de encantamento conhecido pelo nome do item (só rotula/limita o
// que a base já sabe; sem sistema conhecido, os 3 slots ficam livres).
// Ilusión/Automatron: módulos/automódulos ocupam os slots 4 → 3 → 2.
function sistemaEncantamento(nome) {
  const n = normalizar(nome);
  if (!n) return null;
  if (n.includes("automatron")) return { rotulo: "Automódulo", grupo: "Automódulos Automatron" };
  if (n.includes("ilusion") || n.includes("ilusión")) return { rotulo: "Módulo", grupo: "Módulos Ilusión" };
  if (n.includes("bota temporal") || n.includes("botas temporais")) return { rotulo: "Encant.", grupo: "Botas Temporais (Glastheim)" };
  if (n.includes("diadema temporal")) return { rotulo: "Encant.", grupo: "Diadema Temporal e Insígnias (Glastheim Infernal / Tumba da Honra)" };
  return null;
}

function rotuloMaos(maos) {
  return maos === 2 ? "duas mãos" : maos === 1 ? "uma mão" : "";
}

// ===== Tooltip de bônus (efeitos/atributos do item) =====
// Traduz uma entrada de data/bonus.json para linhas legíveis em pt-BR.
// Só mostra o que está cadastrado; nada é inventado.
const ROTULOS_BONUS = {
  atq: ["ATQ", ""], atqPct: ["ATQ", "%"], atqm: ["ATQM", ""], atqmPct: ["ATQM", "%"],
  def: ["DEF", ""], defm: ["DEFM", ""], hp: ["HP", ""], hpPct: ["HP", "%"],
  sp: ["SP", ""], spPct: ["SP", "%"], precisao: ["Precisão", ""],
  esquiva: ["Esquiva", ""], critico: ["CRIT", ""], aspd: ["ASPD", ""],
  aspdPct: ["Vel. de ataque", "%"], conjVariavelPct: ["Conjuração variável", "%"],
  conjFixaSeg: ["Conjuração fixa", "s"], posConjPct: ["Pós-conjuração", "%"],
  danoFisicoPct: ["Dano físico", "%"], danoMagicoPct: ["Dano mágico", "%"],
};

function fmtNum(v) {
  return String(v).replace(".", ",");
}
function fmtSinal(v, sufixo = "") {
  return `${v > 0 ? "+" : ""}${fmtNum(v)}${sufixo}`;
}

// Linhas de um parcial de bônus ({atq: 100, attr: {INT: 5}, ...}).
function linhasParcial(parcial) {
  if (!parcial) return [];
  const linhas = [];
  Object.entries(ROTULOS_BONUS).forEach(([chave, [rotulo, sufixo]]) => {
    if (parcial[chave]) linhas.push(`${rotulo} ${fmtSinal(parcial[chave], sufixo)}`);
  });
  if (parcial.attr) {
    Object.entries(parcial.attr).forEach(([k, v]) => { if (v) linhas.push(`${k} ${fmtSinal(v)}`); });
  }
  if (parcial.talentos) {
    Object.entries(parcial.talentos).forEach(([k, v]) => { if (v) linhas.push(`${k} ${fmtSinal(v)}`); });
  }
  if (parcial.resistencia) {
    Object.entries(parcial.resistencia).forEach(([prop, v]) => {
      if (v) linhas.push(`Resistência a ${prop} ${fmtSinal(v, "%")}`);
    });
  }
  return linhas;
}

const juntar = (linhas) => linhas.join(" · ");

// Todas as linhas de efeito de uma entrada do bonus.json.
export function linhasBonus(entrada) {
  if (!entrada) return [];
  const linhas = [...linhasParcial(entrada)];
  if (entrada.porRefino) {
    const cada = entrada.porRefinoCada || 1;
    const base = juntar(linhasParcial(entrada.porRefino));
    if (base) linhas.push(cada > 1
      ? `Por refino: ${base} a cada ${cada} refinos`
      : `Por refino: ${base} por refino`);
  }
  if (entrada.refinoMinimo) {
    Object.entries(entrada.refinoMinimo)
      .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
      .forEach(([min, parcial]) => {
        const base = juntar(linhasParcial(parcial));
        if (base) linhas.push(`Refino +${String(min).replace("+", "")} ou mais: ${base}`);
        if (parcial && parcial.nota) linhas.push(`Refino +${String(min).replace("+", "")} ou mais: ${parcial.nota}`);
      });
  }
  if (entrada.porNivel) {
    const p = entrada.porNivel;
    const base = juntar(linhasParcial(p.bonus));
    if (base) linhas.push(`A cada ${p.cada || 1} níveis${p.ate ? ` (até o nível ${p.ate})` : ""}: ${base}`);
  }
  if (entrada.nivelMinimo) {
    Object.entries(entrada.nivelMinimo)
      .sort((a, b) => +a[0] - +b[0])
      .forEach(([min, parcial]) => {
        const base = juntar(linhasParcial(parcial));
        if (base) linhas.push(`Nível ${min}+: ${base}`);
        if (parcial && parcial.nota) linhas.push(`Nível ${min}+: ${parcial.nota}`);
      });
  }
  if (entrada.porAtributoBase) {
    Object.entries(entrada.porAtributoBase).forEach(([attr, regra]) => {
      const base = juntar(linhasParcial(regra.bonus));
      if (base) linhas.push(`A cada ${regra.cada || 1} de ${attr} base: ${base}`);
    });
  }
  if (entrada.atributoBaseMinimo) {
    Object.entries(entrada.atributoBaseMinimo).forEach(([attr, marcos]) => {
      Object.entries(marcos).sort((a, b) => +a[0] - +b[0]).forEach(([min, parcial]) => {
        const base = juntar(linhasParcial(parcial));
        if (base) linhas.push(`${attr} base ${min}+: ${base}`);
        if (parcial && parcial.nota) linhas.push(`${attr} base ${min}+: ${parcial.nota}`);
      });
    });
  }
  if (entrada.conjunto) {
    const lista = Array.isArray(entrada.conjunto) ? entrada.conjunto : [entrada.conjunto];
    lista.forEach((c) => {
      const base = juntar(linhasParcial(c.bonus));
      const pecas = (c.pecas || []).join(" + ");
      const notaConjunto = c.bonus && c.bonus.nota ? c.bonus.nota : "";
      const detalhe = [base, notaConjunto].filter(Boolean).join(" · ");
      linhas.push(`Conjunto ${c.nome || pecas}${detalhe ? `: ${detalhe}` : ""}`);
    });
  }
  if (entrada.nota) {
    String(entrada.nota).split(";").map((t) => t.trim()).filter(Boolean)
      .forEach((t) => linhas.push(`Efeito: ${t}`));
  }
  return linhas;
}

// Nome exibido com os slots de carta, igual ao database (Divine Pride):
// "Báculo Adulter Fides [2]". O nome interno (chave da build salva e do
// bonus.json) NÃO muda — [slots] é só exibição (pedido do Brunno em
// 30/12/2026: slots exatamente como no Divine Pride, 0/1/2/3).
export function nomeComSlots(item) {
  if (!item || !item.nome) return "";
  return item.slots != null && !/\[\d\]\s*$/.test(item.nome)
    ? `${item.nome} [${item.slots}]` : item.nome;
}

// HTML do tooltip flutuante, no padrão do balão do Divine Pride (print do
// Brunno em 30/12/2026): título com [slots], ilustração grande à esquerda
// e descrição à direita, separadora tracejada, efeitos em azul linha a
// linha na ordem da descrição do cliente e bloco final com Tipo, ATQ/ATQM,
// Nota, Peso, Nível da arma/equipamento, Nível necessário e Classes.
// Campo sem confirmação na base simplesmente não aparece — nada inventado.
// Só efeito útil: os campos internos "fonte" e "notaInterna" do bonus.json
// (proveniência/bastidor) nunca são exibidos.
export function htmlTooltip(db, tipo, item, subtitulo) {
  if (!item || !item.nome) return "";
  const entrada = !db ? null
    : tipo === "carta" ? db.bonusCarta(item.nome)
    : tipo === "encantamento" ? db.bonusEncantamento(item.nome)
    : db.bonusEquipamento(item.nome);
  // Efeitos na ordem da descrição (campo "efeitos" da base; "@" = título
  // de marco, ex. "@Refino +7 ou mais:"). Sem descrição coletada, cai
  // para as linhas geradas do bônus estruturado, também em azul.
  const efeitos = Array.isArray(item.efeitos) && item.efeitos.length
    ? item.efeitos
    : linhasBonus(entrada);
  const htmlEfeitos = efeitos.length
    ? `<div class="tt-efeitos">${efeitos.map((l) => l === "---"
        ? `<hr class="tt-sep">`
        : String(l).startsWith("@")
          ? `<div class="tt-marco">${esc(String(l).slice(1))}</div>`
          : `<div class="tt-efeito">${esc(l)}</div>`).join("")}</div>`
    : !entrada
      ? `<div class="tt-sem">Bônus não cadastrado na base (soma 0).</div>`
      : `<div class="tt-sem">Sem bônus numérico estruturado na base.</div>`;
  const rodape = [];
  const tipoDet = item.tipoDetalhado || (tipo === "carta" ? "Carta" : "");
  if (tipoDet) rodape.push(`<b>Tipo:</b> ${esc(tipoDet)}`);
  const atqAtqm = [
    item.atqBase != null ? `<b>ATQ:</b> ${esc(item.atqBase)}` : "",
    item.atqmBase != null ? `ATQM: ${esc(item.atqmBase)}` : "",
  ].filter(Boolean).join(" ");
  if (atqAtqm) rodape.push(atqAtqm);
  const defDefm = [
    item.defBase != null ? `<b>DEF:</b> ${esc(item.defBase)}` : "",
    item.defmBase != null ? `DEFM: ${esc(item.defmBase)}` : "",
  ].filter(Boolean).join(" ");
  if (defDefm) rodape.push(defDefm);
  if (item.notaItem) rodape.push(`<b>Nota:</b> ${esc(item.notaItem)}`);
  if (item.peso != null) rodape.push(`<b>Peso:</b> ${esc(item.peso)}`);
  if (item.nivelArma != null) rodape.push(`<b>Nível da arma:</b> ${esc(item.nivelArma)}`);
  if (item.nivelEquip != null) rodape.push(`<b>Nível do equip.:</b> ${esc(item.nivelEquip)}`);
  if (item.nivelNecessario != null) rodape.push(`<b>Nível necessário:</b> ${esc(item.nivelNecessario)}`);
  if (item.classes) rodape.push(`<b>Classes:</b> ${esc(item.classes)}`);
  const ilustracao = item.ilustracao || item.img;
  return `<div class="tt-titulo">${esc(nomeComSlots(item))}</div>
  <div class="tt-cabeca">
   ${ilustracao ? `<span class="tt-arte"><img src="${esc(ilustracao)}" alt="" loading="lazy" onerror="this.parentNode.style.display='none'"></span>` : ""}
   <span class="tt-desc">${item.descricao ? esc(item.descricao) : (subtitulo ? esc(subtitulo) : "")}</span>
  </div>
  <hr class="tt-sep">
  ${htmlEfeitos}
  ${rodape.length ? `<hr class="tt-sep"><div class="tt-rodape">${rodape.map((l) => `<div>${l}</div>`).join("")}</div>` : ""}`;
}

// Nomes equipados neste slot sem bônus cadastrado em data/bonus.json.
function semBonus(db, e) {
  if (!e || !db.BONUS) return [];
  const faltam = [];
  if (e.nome && !db.bonusEquipamento(e.nome)) faltam.push(e.nome);
  if (e.carta && !db.bonusCarta(e.carta)) faltam.push(e.carta);
  listaEncantamentos(e).forEach((nome) => {
    if (nome && !db.bonusEncantamento(nome)) faltam.push(nome);
  });
  return faltam;
}

// Chips discretos estilo simulador: refino, Carta, Encant. 2/3/4.
// Preenchido mostra nome curto (title = nome inteiro; carta com sprite);
// vazio fica apagado com o rótulo do slot, como na imagem de referência.
function chipsSlot(db, id, e) {
  const refino = e && e.refino !== "" && e.refino != null ? +e.refino : 0;
  const cartaItem = e && e.carta
    ? db.cartasDoSlot(id).find((c) => c.nome === e.carta) : null;
  const chip = (rotulo, valor, item, campo) => valor
    ? `<span class="equip-chip cheio" data-tooltip-chip="${campo}" data-tooltip-nome="${esc(valor)}" title="${esc(rotulo)}: ${esc(valor)}">${item && item.img ? imgItem(item, "chip-ico") : ""}<span class="chip-txt">${esc(valor)}</span></span>`
    : `<span class="equip-chip vazio" title="${esc(rotulo)} — vazio">${esc(rotulo)}</span>`;
  const encs = listaEncantamentos(e);
  return `<span class="equip-chips"><span class="equip-chip refino" title="Refino">+${refino}</span>`
    + chip("Carta", e && e.carta, cartaItem, "carta")
    + encs.map((nome, i) => chip(`Encant. ${i + 2}`, nome, null, `encantamento${i + 2}`)).join("")
    + `</span>`;
}

function linhaSlot(db, id, ico, e, bloqueado = false, arma = null) {
  const rotulo = ROTULOS[id] || id;
  const tem = !!(e && e.nome);
  const refino = e && e.refino !== "" && e.refino != null && +e.refino > 0 ? `+${+e.refino} ` : "";
  const item = tem ? itemSelecionado(db, id, e) : null;
  const maos = id === "arma" && item ? rotuloMaos(item.maos) : "";
  const faltam = semBonus(db, e);
  if (bloqueado) {
    // Igual ao jogo: a arma de duas mãos aparece repetida no slot Escudo
    // (sprite, nome, refino e chips). É só exibição — não é editável e o
    // bônus (inclusive encantamentos) continua contando uma vez só
    // (equipEfetivo remove o escudo do cálculo).
    const refinoArma = arma && arma.refino !== "" && arma.refino != null && +arma.refino > 0 ? `+${+arma.refino} ` : "";
    const itemArma = arma && arma.nome ? itemSelecionado(db, "arma", arma) : null;
    const nomeArma = arma && arma.nome ? refinoArma + nomeComSlots(itemArma || arma) : "Arma de duas mãos";
    return `<button type="button" class="equip-linha bloqueada repetida" data-slot-row="${id}" disabled aria-disabled="true" aria-label="Escudo ocupado por ${esc(nomeArma)}, arma de duas mãos" title="Arma de duas mãos ocupa os slots de arma e escudo">
  ${imgItem(itemArma, "item-ico")}
  <span class="equip-txt"><span class="equip-nome">${esc(nomeArma)}</span>
  ${arma && arma.nome ? chipsSlot(db, "arma", arma) : ""}
  <span class="equip-sub">🔒 duas mãos · ocupa arma + escudo</span></span></button>`;
  }
  return `<button type="button" class="equip-linha${tem ? "" : " vazia"}" data-slot-row="${id}"${tem ? ` data-tooltip-slot="${id}"` : ""} aria-label="Escolher ${rotulo}">
  ${tem ? imgItem(item, "item-ico") : `<span class="item-ico ph slot-emoji">${ico}</span>`}
  <span class="equip-txt"><span class="equip-nome">${tem ? esc(refino + nomeComSlots(item || e)) : `${rotulo} — vazio`}</span>
  ${maos ? `<span class="equip-sub">${esc(maos)}</span>` : ""}
  ${tem ? chipsSlot(db, id, e) : ""}
  ${faltam.length ? `<span class="equip-sub bonus-falta" title="Sem bônus cadastrado na base (soma 0): ${esc(faltam.join(" · "))}">bônus não cadastrado</span>` : ""}</span></button>`;
}

export function htmlEquipamentos(db, meta, s) {
  const porId = {};
  db.SLOTS.forEach(([id, nome, ico]) => { porId[id] = ico; });
  const bloqueado = escudoBloqueado(db, s);
  const coluna = (ids) => ids.map((id) => linhaSlot(db, id, porId[id] || "•", s.equip[id] || {}, id === "escudo" && bloqueado, s.equip.arma || {})).join("");
  return `<div class="janela equip-janela"><div class="titulo"><span>🛡️ Equipamentos — ${esc(meta.nome)}</span></div><div class="corpo">
 <div class="equip-palco">
  <div class="equip-col equip-esq">${coluna(POSICOES.esquerda)}</div>
  <div class="spritebox equip-centro">
   ${htmlSpriteClasse(db, meta)}
   <div class="cn">${esc(meta.nome)}</div><div class="ct">nível ${s.nivel}</div>
  </div>
  <div class="equip-col equip-dir">${coluna(POSICOES.direita)}</div>
 </div>
 <div class="equip-editor" hidden></div>
 <div class="selecao-overlay" hidden>
  <div class="janela selecao-janela" role="dialog" aria-modal="true" aria-label="Selecionar equipamento">
   <div class="titulo"><span class="selecao-titulo">Selecionar</span>
    <button type="button" class="equip-fechar selecao-fechar" aria-label="Fechar seleção">✕</button></div>
   <div class="corpo selecao-corpo">
    <input type="text" autocomplete="off" class="selecao-busca" placeholder="🔎 Buscar pelo nome…" aria-label="Buscar pelo nome">
    <div class="selecao-filtros" role="group" aria-label="Filtros"></div>
    <div class="selecao-contagem hint"></div>
    <div class="selecao-lista" role="listbox" aria-label="Itens da base"></div>
    <div class="selecao-rodape"></div>
    <div class="hint">Passe o mouse (ou toque no ⓘ) para ver os efeitos e bônus de cada item. Clique no item para equipar.</div>
   </div>
  </div>
 </div>
 <div class="equip-tooltip" role="tooltip" hidden></div>
 <div class="equip-rodape"><span class="equip-exibir">☑ Exibir Equip.</span>
  <span class="hint">Clique num slot para escolher na base (bROWiki/Divine Pride). Passe o mouse num equipamento para ver os bônus.</span>
  <button type="button" data-act="resetEquip" class="warn equip-limpar">Limpar equipamentos</button></div>
 </div></div>`;
}

function campoBusca(id, campo, valor, placeholder, itemSel) {
  const limpar = campo === "nome" ? "" :
    `<button type="button" class="campo-limpar" data-limpar="${campo}" title="Limpar ${esc(placeholder)}" aria-label="Limpar ${esc(placeholder)}">✕</button>`;
  return `<div class="buscawrap">${campo === "nome" ? imgItem(itemSel, "item-ico slot-ico") : ""}
  <input type="text" autocomplete="off" placeholder="${placeholder}" value="${esc(valor || "")}"
   data-equip="${id}" data-campo="${campo}" data-busca="${campo}" aria-label="${placeholder}">
  <button type="button" class="campo-lista" data-abrir-selecao="${campo}"
   title="Escolher na lista (com bônus no tooltip)" aria-label="Escolher ${esc(placeholder)} na lista">☰</button>${limpar}
  <div class="sugestoes" hidden></div></div>`;
}

export function ligarEquipamentos(raiz, s, salvar, db) {
  const editor = raiz.querySelector(".equip-editor");
  const overlay = raiz.querySelector(".selecao-overlay");
  const tooltip = raiz.querySelector(".equip-tooltip");
  if (!editor) return;

  const atualizarAvisoBonus = (id) => {
    const aviso = editor.querySelector(".bonus-editor-aviso");
    if (!aviso) return;
    const faltam = semBonus(db, s.equip[id] || {});
    aviso.textContent = faltam.length
      ? `⚠️ Bônus não cadastrado na base (soma 0): ${faltam.join(" · ")}`
      : "";
  };

  // Grava um campo do slot (nome/carta/encantamento/refino), salva e
  // atualiza a linha. Usado pelo editor e pela janela de seleção.
  const gravarCampo = (id, campo, valor, item) => {
    if (id === "escudo" && escudoBloqueado(db, s)) return;
    s.equip[id] = s.equip[id] || {};
    if (campo.startsWith("encantamento")) {
      // Encant. 2/3/4: cada posição grava/limpa sozinha, sem apagar
      // as outras; o campo antigo único some na migração.
      const lista = listaEncantamentos(s.equip[id]);
      lista[+campo.slice(-1) - 2] = valor;
      s.equip[id].encantamentos = lista;
      delete s.equip[id].encantamento;
    } else {
      s.equip[id][campo] = campo === "refino"
        ? (valor === "" ? "" : clamp(valor, 0, 20))
        : valor;
    }
    if (campo === "nome") {
      const daBase = item || db.itensDoSlot(id).find((x) => x.nome === valor);
      s.equip[id].img = daBase && daBase.img ? daBase.img : "";
      // Arma de duas mãos ocupa arma + escudo: limpa o escudo equipado.
      if (id === "arma" && daBase && daBase.maos === 2) s.equip.escudo = {};
    }
    salvar();
    atualizarLinha(id);
    if (id === "arma") atualizarLinha("escudo");
    atualizarAvisoBonus(id);
  };

  const ligarLinha = (linha, id) => {
    linha.onclick = () => abrirSelecao(id, "nome");
    // Hover/foco no equipamento já equipado: tooltip com os bônus.
    if (linha.dataset.tooltipSlot) {
      const mostrar = (ev) => {
        const e = s.equip[id] || {};
        if (!e.nome) return;
        const item = itemSelecionado(db, id, e) || { nome: e.nome, img: e.img };
        mostrarTooltip("equipamento", item, subtituloItem(id, "nome", item), linha, ev);
      };
      linha.addEventListener("mouseenter", mostrar);
      linha.addEventListener("mousemove", (ev) => posicionarTooltip(linha, ev));
      linha.addEventListener("mouseleave", esconderTooltip);
      linha.addEventListener("focus", mostrar);
      linha.addEventListener("blur", esconderTooltip);
    }
    // Chips de carta/encantamentos já equipados: tooltip com o bônus
    // da carta/encantamento (mesmo componente da seleção).
    linha.querySelectorAll("[data-tooltip-chip]").forEach((chipEl) => {
      const campo = chipEl.dataset.tooltipChip;
      const nome = chipEl.dataset.tooltipNome;
      const item = campo === "carta"
        ? db.cartasDoSlot(id).find((c) => c.nome === nome) || { nome }
        : db.encantamentosDoSlot(id).find((c) => c.nome === nome) || { nome };
      chipEl.addEventListener("mouseenter", (ev) => {
        ev.stopPropagation();
        mostrarTooltip(tipoTooltip(campo), item, subtituloItem(id, campo, item), chipEl, ev);
      });
      chipEl.addEventListener("mousemove", (ev) => posicionarTooltip(chipEl, ev));
      chipEl.addEventListener("mouseleave", esconderTooltip);
    });
  };

  const atualizarLinha = (id) => {
    const linha = raiz.querySelector(`[data-slot-row="${id}"]`);
    if (!linha) return;
    const ico = (db.SLOTS.find(([sid]) => sid === id) || [])[2] || "•";
    const tmp = document.createElement("div");
    tmp.innerHTML = linhaSlot(db, id, ico, s.equip[id] || {}, id === "escudo" && escudoBloqueado(db, s), s.equip.arma || {});
    const nova = tmp.firstElementChild;
    ligarLinha(nova, id);
    linha.replaceWith(nova);
  };

  // ===== Tooltip flutuante de bônus =====
  // Aparece ao lado do item (mouse) ou abaixo dele (toque no ⓘ/foco),
  // sempre dentro da tela. pointer-events:none no CSS: nunca trava a
  // rolagem da lista nem rouba o clique de escolher.
  let tooltipFixado = false;
  function subtituloItem(id, campo, item) {
    const rotulo = ROTULOS[id] || id;
    if (campo === "carta") return `Carta · ${rotulo}`;
    if (campo && campo.startsWith("encantamento")) {
      return `Encant. ${campo.slice(-1)}${item && item.grupo ? " · " + item.grupo : ""}`;
    }
    const partes = [rotulo];
    if (item && item.tipo) partes.push(item.tipo);
    if (item && item.maos) partes.push(rotuloMaos(item.maos));
    return partes.join(" · ");
  }
  function posicionarTooltip(ancora, ev) {
    if (!tooltip || tooltip.hidden || !ancora) return;
    const margem = 10;
    const largura = tooltip.offsetWidth || 300;
    const altura = tooltip.offsetHeight || 160;
    const telaW = window.innerWidth || 1024;
    const telaH = window.innerHeight || 768;
    const ret = ancora.getBoundingClientRect
      ? ancora.getBoundingClientRect() : { left: 0, right: 0, top: 0, bottom: 0 };
    let x, y;
    if (ev && ev.clientX != null && ev.type && ev.type.startsWith("mouse")) {
      // Ao lado do cursor; se não couber à direita, vai para a esquerda.
      x = ev.clientX + 18;
      if (x + largura > telaW - margem) x = ev.clientX - largura - 14;
      y = ev.clientY + 14;
    } else {
      // Toque/foco: abaixo do item, alinhado à esquerda dele.
      x = ret.left;
      y = ret.bottom + 6;
      if (y + altura > telaH - margem) y = ret.top - altura - 6;
    }
    x = Math.max(margem, Math.min(x, telaW - largura - margem));
    y = Math.max(margem, Math.min(y, telaH - altura - margem));
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  }
  function mostrarTooltip(tipo, item, subtitulo, ancora, ev, fixar = false) {
    if (!tooltip || !item) return;
    tooltip.innerHTML = htmlTooltip(db, tipo, item, subtitulo);
    tooltip.hidden = false;
    tooltipFixado = !!fixar;
    posicionarTooltip(ancora, ev);
  }
  function esconderTooltip() {
    if (!tooltip) return;
    tooltip.hidden = true;
    tooltipFixado = false;
  }
  const tipoTooltip = (campo) => campo === "carta" ? "carta"
    : campo && campo.startsWith("encantamento") ? "encantamento" : "equipamento";
  // Liga hover/foco de tooltip num elemento que representa um item.
  const ligarTooltip = (el, id, campo, item) => {
    const mostrar = (ev) => mostrarTooltip(tipoTooltip(campo), item, subtituloItem(id, campo, item), el, ev);
    el.addEventListener("mouseenter", mostrar);
    el.addEventListener("mousemove", (ev) => posicionarTooltip(el, ev));
    el.addEventListener("mouseleave", () => { if (!tooltipFixado) esconderTooltip(); });
    el.addEventListener("focus", mostrar);
    el.addEventListener("blur", () => { if (!tooltipFixado) esconderTooltip(); });
  };

  // ===== Janela de seleção separada (modal estilo jogo) =====
  // Filtro dentro da janela de cada slot: a lista já vem só com itens
  // daquele slot; arma filtra uma/duas mãos e tipo; carta só do slot;
  // encantamento filtra por grupo. Rolagem só dentro da lista.
  let selecao = null; // {id, campo, maos, tipoArma, grupo}
  const selBusca = overlay ? overlay.querySelector(".selecao-busca") : null;
  const selFiltros = overlay ? overlay.querySelector(".selecao-filtros") : null;
  const selLista = overlay ? overlay.querySelector(".selecao-lista") : null;
  const selTitulo = overlay ? overlay.querySelector(".selecao-titulo") : null;
  const selContagem = overlay ? overlay.querySelector(".selecao-contagem") : null;
  const selRodape = overlay ? overlay.querySelector(".selecao-rodape") : null;

  const fonteSelecao = () => {
    const { id, campo } = selecao;
    if (campo === "nome") return db.itensDoSlot(id);
    if (campo === "carta") return db.cartasDoSlot(id);
    return db.encantamentosDoSlot(id);
  };
  const valorAtual = () => {
    const e = s.equip[selecao.id] || {};
    if (selecao.campo === "nome") return e.nome || "";
    if (selecao.campo === "carta") return e.carta || "";
    return listaEncantamentos(e)[+selecao.campo.slice(-1) - 2] || "";
  };
  const tituloSelecao = () => {
    const rotulo = ROTULOS[selecao.id] || selecao.id;
    if (selecao.campo === "nome") return `Escolher ${rotulo}`;
    if (selecao.campo === "carta") return `Escolher carta — ${rotulo}`;
    const sistema = sistemaEncantamento(s.equip[selecao.id] && s.equip[selecao.id].nome);
    return `Escolher ${sistema ? sistema.rotulo : "Encant."} ${selecao.campo.slice(-1)} — ${rotulo}`;
  };

  function renderFiltros() {
    if (!selFiltros) return;
    const { id, campo } = selecao;
    const rotulo = ROTULOS[id] || id;
    const chip = (grupo, valor, texto, ativo) =>
      `<button type="button" class="filtro-chip${ativo ? " ativo" : ""}" data-filtro="${grupo}" data-valor="${esc(valor)}" aria-pressed="${ativo}">${esc(texto)}</button>`;
    let html = "";
    if (campo === "nome" && id === "arma") {
      html += chip("maos", "todas", "Todas", selecao.maos === "todas");
      html += chip("maos", "1", "Uma mão", selecao.maos === "1");
      html += chip("maos", "2", "Duas mãos", selecao.maos === "2");
      const tipos = [...new Set(db.itensDoSlot("arma").map((i) => i.tipo).filter(Boolean))].sort();
      html += chip("tipoArma", "", "Todos os tipos", !selecao.tipoArma);
      html += tipos.map((t) => chip("tipoArma", t, t, selecao.tipoArma === t)).join("");
    } else if (campo === "nome") {
      html += `<span class="filtro-chip ativo fixo" aria-current="true">Somente ${esc(rotulo)}</span>`;
    } else if (campo === "carta") {
      html += `<span class="filtro-chip ativo fixo" aria-current="true">Somente cartas de ${esc(rotulo)}</span>`;
    } else {
      const grupos = [...new Set(fonteSelecao().map((i) => i.grupo).filter(Boolean))];
      html += chip("grupo", "", "Todos os grupos", !selecao.grupo);
      html += grupos.map((g) => chip("grupo", g, g, selecao.grupo === g)).join("");
    }
    selFiltros.innerHTML = html;
    selFiltros.querySelectorAll("[data-filtro]").forEach((b) => {
      b.onclick = () => {
        selecao[b.dataset.filtro] = b.dataset.valor;
        renderFiltros();
        renderLista();
      };
    });
  }

  function itensFiltrados() {
    let lista = fonteSelecao();
    if (selecao.campo === "nome" && selecao.id === "arma") {
      if (selecao.maos === "1" || selecao.maos === "2") {
        lista = lista.filter((i) => i.maos === +selecao.maos);
      }
      if (selecao.tipoArma) lista = lista.filter((i) => i.tipo === selecao.tipoArma);
    }
    if (selecao.campo.startsWith("encantamento") && selecao.grupo) {
      lista = lista.filter((i) => i.grupo === selecao.grupo);
    }
    return filtrarItens(lista, selBusca ? selBusca.value : "", lista.length || 1);
  }

  function renderLista() {
    if (!selLista) return;
    esconderTooltip();
    const resultados = itensFiltrados();
    const atual = valorAtual();
    if (selContagem) {
      selContagem.textContent = `${resultados.length} ${resultados.length === 1 ? "item" : "itens"} na base`
        + (atual ? ` · atual: ${atual}` : "");
    }
    if (!resultados.length) {
      selLista.innerHTML = `<div class="sug-vazia">Nada na base com esse filtro/busca — ajuste o filtro ou use o texto livre abaixo.</div>`;
    } else {
      selLista.innerHTML = resultados.map((item, idx) => {
        const sub = [item.tipo, item.maos ? rotuloMaos(item.maos) : "", item.grupo]
          .filter(Boolean).join(" · ");
        const ehAtual = item.nome === atual;
        return `<div class="sel-item${ehAtual ? " atual" : ""}" data-idx="${idx}">
         <button type="button" class="sel-escolher" role="option" aria-selected="${ehAtual}">
          ${imgItem(item, "item-ico")}
          <span class="sel-txt"><span class="sug-nome">${esc(nomeComSlots(item))}</span>
          ${sub ? `<span class="sug-tipo">${esc(sub)}</span>` : ""}</span>
          ${ehAtual ? `<span class="sel-atual">equipado</span>` : ""}
         </button>
         <button type="button" class="sel-info" aria-label="Ver bônus de ${esc(item.nome)}" title="Ver bônus">ⓘ</button>
        </div>`;
      }).join("");
      selLista.querySelectorAll(".sel-item").forEach((linha) => {
        const item = resultados[+linha.dataset.idx];
        const escolher = linha.querySelector(".sel-escolher");
        const info = linha.querySelector(".sel-info");
        ligarTooltip(escolher, selecao.id, selecao.campo, item);
        escolher.onclick = () => escolherItem(item);
        // Celular: tocar no ⓘ mostra/esconde o tooltip sem equipar.
        info.onclick = (ev) => {
          ev.stopPropagation();
          if (!tooltip.hidden && tooltipFixado
              && tooltip.querySelector(".tt-titulo")
              && tooltip.querySelector(".tt-titulo").textContent === item.nome) {
            esconderTooltip();
          } else {
            mostrarTooltip(tipoTooltip(selecao.campo), item,
              subtituloItem(selecao.id, selecao.campo, item), linha, null, true);
          }
        };
      });
    }
    renderRodape(resultados);
  }

  function renderRodape(resultados) {
    if (!selRodape) return;
    const { id, campo } = selecao;
    const termo = selBusca ? selBusca.value.trim() : "";
    const exato = (resultados || []).some((i) => i.nome === termo);
    const botoes = [];
    if (campo === "nome") {
      botoes.push(`<button type="button" class="selecao-btn" data-rodape="editar">✏️ Carta, encantamentos e refino</button>`);
      if ((s.equip[id] || {}).nome) {
        botoes.push(`<button type="button" class="selecao-btn warn" data-rodape="remover">Remover equipamento</button>`);
      }
    } else if (valorAtual()) {
      botoes.push(`<button type="button" class="selecao-btn warn" data-rodape="limpar">Limpar este campo</button>`);
    }
    if (termo && !exato) {
      botoes.push(`<button type="button" class="selecao-btn" data-rodape="livre">Usar “${esc(termo)}” (texto livre)</button>`);
    }
    selRodape.innerHTML = botoes.join("");
    selRodape.querySelectorAll("[data-rodape]").forEach((b) => {
      b.onclick = () => {
        const acao = b.dataset.rodape;
        if (acao === "editar") { fecharSelecao(); abrirEditor(id); }
        else if (acao === "remover") {
          s.equip[id] = {};
          salvar(); atualizarLinha(id);
          if (id === "arma") atualizarLinha("escudo");
          fecharSelecao();
        } else if (acao === "limpar") {
          gravarCampo(id, campo, "", null);
          fecharSelecao(); abrirEditor(id);
        } else if (acao === "livre") {
          escolherItem({ nome: termo });
        }
      };
    });
  }

  function escolherItem(item) {
    const { id, campo } = selecao;
    gravarCampo(id, campo, item.nome, item);
    fecharSelecao();
    // Escolheu: volta ao editor do slot (carta, Encant. 2/3/4, refino).
    abrirEditor(id);
  }

  function abrirSelecao(id, campo) {
    if (id === "escudo" && escudoBloqueado(db, s)) return;
    if (!overlay) { abrirEditor(id); return; }
    const sistema = campo.startsWith("encantamento")
      ? sistemaEncantamento(s.equip[id] && s.equip[id].nome) : null;
    selecao = {
      id, campo, maos: "todas", tipoArma: "",
      grupo: sistema ? sistema.grupo : "",
    };
    if (selTitulo) selTitulo.textContent = tituloSelecao();
    if (selBusca) selBusca.value = "";
    overlay.hidden = false;
    document.body.classList.add("selecao-aberta");
    renderFiltros();
    renderLista();
    if (selLista) selLista.scrollTop = 0;
    // Desktop: já digita a busca. Celular: não abre o teclado de cara.
    if (selBusca && window.matchMedia && window.matchMedia("(pointer:fine)").matches) {
      selBusca.focus();
    }
  }

  function fecharSelecao() {
    esconderTooltip();
    if (overlay) overlay.hidden = true;
    document.body.classList.remove("selecao-aberta");
    selecao = null;
  }

  if (overlay) {
    overlay.querySelector(".selecao-fechar").onclick = fecharSelecao;
    overlay.addEventListener("mousedown", (ev) => {
      if (ev.target === overlay) fecharSelecao();
    });
    overlay.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        if (!tooltip.hidden) esconderTooltip();
        else fecharSelecao();
      }
    });
    if (selBusca) selBusca.addEventListener("input", renderLista);
    // Rolar a lista esconde o tooltip (ele não trava a rolagem).
    if (selLista) selLista.addEventListener("scroll", () => {
      if (!tooltipFixado) esconderTooltip();
    }, { passive: true });
  }

  // ===== Editor do slot (carta, Encant. 2/3/4, refino) =====
  const ligarCampos = () => {
    const fecharTodas = (exceto) => editor.querySelectorAll(".sugestoes").forEach((d) => {
      if (d !== exceto) d.hidden = true;
    });
    editor.querySelectorAll("[data-limpar]").forEach((b) => {
      b.onclick = () => {
        const campo = b.dataset.limpar;
        const input = editor.querySelector(`[data-campo="${campo}"]`);
        if (input) { input.value = ""; input.dispatchEvent(new Event("change")); input.focus(); }
      };
    });
    editor.querySelectorAll("[data-abrir-selecao]").forEach((b) => {
      const campo = b.dataset.abrirSelecao;
      const input = editor.querySelector(`[data-campo="${campo}"]`);
      b.onclick = () => abrirSelecao(input ? input.dataset.equip : b.closest("[data-slot-row]")?.dataset.slotRow, campo);
    });
    editor.querySelectorAll("[data-equip]").forEach((i) => {
      const id = i.dataset.equip, campo = i.dataset.campo;
      const gravar = (valor, item) => gravarCampo(id, campo, valor, item);
      i.onchange = () => gravar(i.value, null);
      if (!i.dataset.busca || !db) return;
      const caixa = i.parentNode.querySelector(".sugestoes");
      const fonte = () => {
        if (campo === "nome") return db.itensDoSlot(id);
        if (campo === "carta") return db.cartasDoSlot(id);
        const todos = db.encantamentosDoSlot(id);
        // Sistema conhecido (Ilusión/Automatron/Temporal): os encantamentos
        // do sistema vêm primeiro nas sugestões, sem bloquear os demais.
        const sistema = sistemaEncantamento(s.equip[id] && s.equip[id].nome);
        if (!sistema) return todos;
        return todos.filter((x) => x.grupo === sistema.grupo)
          .concat(todos.filter((x) => x.grupo !== sistema.grupo));
      };
      const mostrar = () => {
        const resultados = filtrarItens(fonte(), i.value);
        fecharTodas(caixa);
        if (!resultados.length) {
          caixa.innerHTML = `<div class="sug-vazia">Nada na base — pode escrever livremente ou abrir a lista no ☰</div>`;
        } else {
          caixa.innerHTML = resultados.map((item, idx) =>
            `<button type="button" class="sug" data-idx="${idx}">${campo === "nome" || campo === "carta" ? imgItem(item, "item-ico") : ""}<span class="sug-nome">${esc(nomeComSlots(item))}</span>${item.tipo ? `<span class="sug-tipo">${esc(item.tipo)}${item.maos ? " · " + rotuloMaos(item.maos) : ""}</span>` : ""}${item.grupo ? `<span class="sug-tipo">${esc(item.grupo)}</span>` : ""}</button>`
          ).join("");
          caixa.querySelectorAll(".sug").forEach((b) => {
            const item = resultados[+b.dataset.idx];
            ligarTooltip(b, id, campo, item);
            // mousedown (antes do blur) para o clique não se perder
            b.onmousedown = (ev) => {
              ev.preventDefault();
              esconderTooltip();
              i.value = item.nome;
              gravar(item.nome, item);
              caixa.hidden = true;
              if (campo === "nome") {
                const ico = i.parentNode.querySelector(".slot-ico");
                if (ico) ico.outerHTML = imgItem(item, "item-ico slot-ico");
              }
            };
          });
        }
        caixa.hidden = false;
      };
      i.onfocus = mostrar;
      i.oninput = () => { gravar(i.value, null); mostrar(); };
      i.onblur = () => setTimeout(() => { caixa.hidden = true; esconderTooltip(); }, 120);
    });
  };

  function abrirEditor(id) {
    if (id === "escudo" && escudoBloqueado(db, s)) return;
    const e = s.equip[id] || {};
    const rotulo = ROTULOS[id] || id;
    const sistema = sistemaEncantamento(e.nome);
    raiz.querySelectorAll("[data-slot-row]").forEach((l) =>
      l.classList.toggle("editando", l.dataset.slotRow === id));
    editor.innerHTML = `<div class="equip-editor-titulo"><span>${esc(rotulo)}</span>
     <button type="button" class="equip-fechar" aria-label="Fechar">✕</button></div>
    ${campoBusca(id, "nome", e.nome, "🔎 Buscar equipamento", itemSelecionado(db, id, e))}
    <div class="mini"><input type="number" min="0" max="20" placeholder="+refino" value="${e.refino ?? ""}" data-equip="${id}" data-campo="refino" aria-label="Refino">
    ${campoBusca(id, "carta", e.carta, "🃏 Carta")}</div>
    <div class="enc-grid">${listaEncantamentos(e).map((nome, i) =>
      campoBusca(id, `encantamento${i + 2}`, nome,
        `✨ ${sistema ? sistema.rotulo : "Encant."} ${i + 2}`)).join("")}</div>
    <div class="hint bonus-editor-aviso"></div>
    <div class="hint">${sistema
      ? `Sistema ${esc(sistema.grupo)}: ${esc(sistema.rotulo.toLowerCase())}s entram nos slots Encant. 2, 3 e 4. `
      : ""}Clique no ☰ para escolher na lista filtrada do slot, com os bônus no tooltip ao passar o mouse. Digitar parte do nome também funciona; se não estiver na base, pode escrever livremente. Carta é o slot 1; os bônus de carta e dos três encantamentos somam na tela de Atributos.</div>`;
    atualizarAvisoBonus(id);
    editor.hidden = false;
    editor.querySelector(".equip-fechar").onclick = fecharEditor;
    ligarCampos();
    editor.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function fecharEditor() {
    esconderTooltip();
    editor.hidden = true;
    editor.innerHTML = "";
    raiz.querySelectorAll("[data-slot-row]").forEach((l) => l.classList.remove("editando"));
  }

  raiz.querySelectorAll("[data-slot-row]").forEach((l) => ligarLinha(l, l.dataset.slotRow));
}
