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
  const chip = (rotulo, valor, item) => valor
    ? `<span class="equip-chip cheio" title="${esc(rotulo)}: ${esc(valor)}">${item && item.img ? imgItem(item, "chip-ico") : ""}<span class="chip-txt">${esc(valor)}</span></span>`
    : `<span class="equip-chip vazio" title="${esc(rotulo)} — vazio">${esc(rotulo)}</span>`;
  const encs = listaEncantamentos(e);
  return `<span class="equip-chips"><span class="equip-chip refino" title="Refino">+${refino}</span>`
    + chip("Carta", e && e.carta, cartaItem)
    + encs.map((nome, i) => chip(`Encant. ${i + 2}`, nome)).join("")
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
    const nomeArma = arma && arma.nome ? refinoArma + arma.nome : "Arma de duas mãos";
    return `<button type="button" class="equip-linha bloqueada repetida" data-slot-row="${id}" disabled aria-disabled="true" aria-label="Escudo ocupado por ${esc(nomeArma)}, arma de duas mãos" title="Arma de duas mãos ocupa os slots de arma e escudo">
  ${imgItem(itemArma, "item-ico")}
  <span class="equip-txt"><span class="equip-nome">${esc(nomeArma)}</span>
  ${arma && arma.nome ? chipsSlot(db, "arma", arma) : ""}
  <span class="equip-sub">🔒 duas mãos · ocupa arma + escudo</span></span></button>`;
  }
  return `<button type="button" class="equip-linha${tem ? "" : " vazia"}" data-slot-row="${id}" aria-label="Editar ${rotulo}">
  ${tem ? imgItem(item, "item-ico") : `<span class="item-ico ph slot-emoji">${ico}</span>`}
  <span class="equip-txt"><span class="equip-nome">${tem ? esc(refino + e.nome) : `${rotulo} — vazio`}</span>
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
 <div class="equip-rodape"><span class="equip-exibir">☑ Exibir Equip.</span>
  <span class="hint">Clique num slot para buscar na base (bROWiki/Divine Pride) ou escrever livremente.</span>
  <button type="button" data-act="resetEquip" class="warn equip-limpar">Limpar equipamentos</button></div>
 </div></div>`;
}

function campoBusca(id, campo, valor, placeholder, itemSel) {
  const limpar = campo === "nome" ? "" :
    `<button type="button" class="campo-limpar" data-limpar="${campo}" title="Limpar ${esc(placeholder)}" aria-label="Limpar ${esc(placeholder)}">✕</button>`;
  return `<div class="buscawrap">${campo === "nome" ? imgItem(itemSel, "item-ico slot-ico") : ""}
  <input type="text" autocomplete="off" placeholder="${placeholder}" value="${esc(valor || "")}"
   data-equip="${id}" data-campo="${campo}" data-busca="${campo}" aria-label="${placeholder}">${limpar}
  <div class="sugestoes" hidden></div></div>`;
}

export function ligarEquipamentos(raiz, s, salvar, db) {
  const editor = raiz.querySelector(".equip-editor");
  if (!editor) return;

  const atualizarAvisoBonus = (id) => {
    const aviso = editor.querySelector(".bonus-editor-aviso");
    if (!aviso) return;
    const faltam = semBonus(db, s.equip[id] || {});
    aviso.textContent = faltam.length
      ? `⚠️ Bônus não cadastrado na base (soma 0): ${faltam.join(" · ")}`
      : "";
  };

  const atualizarLinha = (id) => {
    const linha = raiz.querySelector(`[data-slot-row="${id}"]`);
    if (!linha) return;
    const ico = (db.SLOTS.find(([sid]) => sid === id) || [])[2] || "•";
    const tmp = document.createElement("div");
    tmp.innerHTML = linhaSlot(db, id, ico, s.equip[id] || {}, id === "escudo" && escudoBloqueado(db, s), s.equip.arma || {});
    const nova = tmp.firstElementChild;
    nova.onclick = () => abrirEditor(id);
    linha.replaceWith(nova);
  };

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
    editor.querySelectorAll("[data-equip]").forEach((i) => {
      const id = i.dataset.equip, campo = i.dataset.campo;
      const gravar = (valor, item) => {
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
          caixa.innerHTML = `<div class="sug-vazia">Nada na base — pode escrever livremente</div>`;
        } else {
          caixa.innerHTML = resultados.map((item, idx) =>
            `<button type="button" class="sug" data-idx="${idx}">${campo === "nome" || campo === "carta" ? imgItem(item, "item-ico") : ""}<span class="sug-nome">${esc(item.nome)}</span>${item.tipo ? `<span class="sug-tipo">${esc(item.tipo)}${item.maos ? " · " + rotuloMaos(item.maos) : ""}</span>` : ""}${item.grupo ? `<span class="sug-tipo">${esc(item.grupo)}</span>` : ""}</button>`
          ).join("");
          caixa.querySelectorAll(".sug").forEach((b) => {
            // mousedown (antes do blur) para o clique não se perder
            b.onmousedown = (ev) => {
              ev.preventDefault();
              const item = resultados[+b.dataset.idx];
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
      i.onblur = () => setTimeout(() => { caixa.hidden = true; }, 120);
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
      : ""}Digite parte do nome e clique para selecionar da base. Se não estiver na base, pode escrever livremente. Carta é o slot 1; os bônus de carta e dos três encantamentos somam na tela de Atributos.</div>`;
    atualizarAvisoBonus(id);
    editor.hidden = false;
    editor.querySelector(".equip-fechar").onclick = fecharEditor;
    ligarCampos();
    const primeiro = editor.querySelector("[data-campo='nome']");
    if (primeiro) primeiro.focus();
    editor.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function fecharEditor() {
    editor.hidden = true;
    editor.innerHTML = "";
    raiz.querySelectorAll("[data-slot-row]").forEach((l) => l.classList.remove("editando"));
  }

  raiz.querySelectorAll("[data-slot-row]").forEach((l) => {
    l.onclick = () => abrirEditor(l.dataset.slotRow);
  });
}
