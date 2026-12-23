// Janela de equipamentos estilo jogo: sprite da classe no centro e os slots
// (topo, meio, baixo, armadura, arma, escudo, capa, calçado, acessórios).
// Seleção por busca a partir da base de dados (data/itens-equipamentos.json,
// data/cartas.json, data/encantamentos.json): digitar parte do nome filtra a
// lista; clicar seleciona. Texto livre continua valendo como reserva.
// Equipamentos mostram a sprite do item (campo "img" da base) na lista de
// busca e no slot equipado, com placeholder se a imagem falhar.
// Registro visual: bônus de item não são calculados nesta versão.
import { clamp, esc } from "./calculadora.js";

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
    else if (n.includes(t)) contem.push(i);
  }
  return comeca.concat(contem).slice(0, limite);
}

function imgItem(item, classe) {
  if (!item || !item.img) return `<span class="${classe} ph">?</span>`;
  return `<span class="${classe}"><img src="${esc(item.img)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('ph');this.parentNode.textContent='?'"></span>`;
}

function campoBusca(id, campo, valor, placeholder, itemSelecionado) {
  return `<div class="buscawrap">${campo === "nome" ? imgItem(itemSelecionado, "item-ico slot-ico") : ""}
  <input type="text" autocomplete="off" placeholder="${placeholder}" value="${esc(valor || "")}"
   data-equip="${id}" data-campo="${campo}" data-busca="${campo}" aria-label="${placeholder}">
  <div class="sugestoes" hidden></div></div>`;
}

export function htmlEquipamentos(db, meta, s) {
  const spriteUrl = db.REGRAS.spriteBaseUrl + encodeURIComponent(meta.sprite);
  let h = `<div class="janela"><div class="titulo"><span>🛡️ Equipamentos — ${esc(meta.nome)}</span></div><div class="corpo">
 <div class="equipgrid">
 <div class="spritebox" style="grid-area:sprite">
 <img src="${spriteUrl}" alt="Sprite de ${esc(meta.nome)}" onerror="this.outerHTML='<div class=\\'ph\\'>${esc(meta.nome[0])}</div>'">
 <div class="cn">${meta.nome}</div><div class="ct">nível ${s.nivel} · sprite: bROWiki</div></div>
 `;
  db.SLOTS.forEach(([id, nome, ico]) => {
    const e = s.equip[id] || {};
    const area = { topo:"topo", meio:"meio", baixo:"baixo", armadura:"armadura", arma:"arma", escudo:"escudo", capa:"capa", calcado:"calcado", acessorio1:"acc1", acessorio2:"acc2" }[id] || "auto";
    const itemSel = e.nome ? (db.itensDoSlot(id).find((i) => i.nome === e.nome) || (e.img ? { nome: e.nome, img: e.img } : null)) : null;
    h += `<div class="slot" style="grid-area:${area}"><label><span class="ico">${ico}</span>${nome}</label>
  ${campoBusca(id, "nome", e.nome, "🔎 Buscar equipamento", itemSel)}
  <div class="mini"><input type="number" min="0" max="20" placeholder="+refino" value="${e.refino ?? ""}" data-equip="${id}" data-campo="refino" aria-label="Refino">
  ${campoBusca(id, "carta", e.carta, "🃏 Carta")}</div>
  ${campoBusca(id, "encantamento", e.encantamento, "✨ Encantamento/módulo")}</div>`;
  });
  h += `</div><div class="hint" style="margin-top:4px">Digite parte do nome e clique para selecionar da base (bROWiki). Se o item não estiver na base, pode escrever o nome livremente.</div></div></div>`;
  return h;
}

export function ligarEquipamentos(raiz, s, salvar, db) {
  const fecharTodas = (exceto) => raiz.querySelectorAll(".sugestoes").forEach((d) => {
    if (d !== exceto) d.hidden = true;
  });
  raiz.querySelectorAll("[data-equip]").forEach((i) => {
    const id = i.dataset.equip, campo = i.dataset.campo;
    const gravar = (valor, item) => {
      s.equip[id] = s.equip[id] || {};
      s.equip[id][campo] = campo === "refino"
        ? (valor === "" ? "" : clamp(valor, 0, 20))
        : valor;
      if (campo === "nome") s.equip[id].img = item && item.img ? item.img : "";
      salvar();
    };
    i.onchange = () => gravar(i.value, null);
    if (!i.dataset.busca || !db) return;
    const caixa = i.parentNode.querySelector(".sugestoes");
    const fonte = () => campo === "nome" ? db.itensDoSlot(id)
      : campo === "carta" ? db.cartasDoSlot(id)
      : db.encantamentosDoSlot(id);
    const mostrar = () => {
      const resultados = filtrarItens(fonte(), i.value);
      fecharTodas(caixa);
      if (!resultados.length) {
        caixa.innerHTML = `<div class="sug-vazia">Nada na base — pode escrever livremente</div>`;
      } else {
        caixa.innerHTML = resultados.map((item, idx) =>
          `<button type="button" class="sug" data-idx="${idx}">${campo === "nome" ? imgItem(item, "item-ico") : ""}<span class="sug-nome">${esc(item.nome)}</span>${item.tipo ? `<span class="sug-tipo">${esc(item.tipo)}</span>` : ""}${item.grupo ? `<span class="sug-tipo">${esc(item.grupo)}</span>` : ""}</button>`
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
}
