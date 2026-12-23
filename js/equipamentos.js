// Janela de equipamentos estilo jogo: sprite da classe no centro e os slots
// (topo, meio, baixo, armadura, arma, escudo, capa, calçado, acessórios).
// A estrutura dos slots vem de data/equipamentos.json.
// Registro visual: nome/refino/carta digitados pelo usuário; bônus de item
// não são calculados nesta versão.
import { clamp, esc } from "./calculadora.js";

export function htmlEquipamentos(db, meta, s) {
  const spriteUrl = db.REGRAS.spriteBaseUrl + encodeURIComponent(meta.sprite);
  let h = `<div class="janela"><div class="titulo"><span>🛡️ Equipamentos — ${esc(meta.nome)}</span></div><div class="corpo">
 <div class="meta" style="margin-bottom:12px">Registre o que está equipado (nome, refino e carta) para acompanhar a build completa. Registro visual: bônus de item não são calculados nesta versão.</div>
 <div class="equipwrap">
 <div class="spritebox">
 <img src="${spriteUrl}" alt="Sprite de ${esc(meta.nome)}" onerror="this.outerHTML='<div class=\\'ph\\'>${esc(meta.nome[0])}</div>'">
 <div class="cn">${meta.nome}</div><div class="ct">nível ${s.nivel} · sprite: bROWiki</div></div>
 <div class="slots">`;
  db.SLOTS.forEach(([id, nome, ico]) => {
    const e = s.equip[id] || {};
    h += `<div class="slot"><label><span class="ico">${ico}</span>${nome}</label>
  <input type="text" placeholder="Nome do item" value="${esc(e.nome || "")}" data-equip="${id}" data-campo="nome">
  <div class="mini"><input type="number" min="0" max="20" placeholder="+refino" value="${e.refino ?? ""}" data-equip="${id}" data-campo="refino" aria-label="Refino">
  <input type="text" placeholder="Carta" value="${esc(e.carta || "")}" data-equip="${id}" data-campo="carta"></div></div>`;
  });
  h += `</div></div></div></div>`;
  return h;
}

export function ligarEquipamentos(raiz, s, salvar) {
  raiz.querySelectorAll("[data-equip]").forEach((i) => {
    i.onchange = () => {
      const id = i.dataset.equip, campo = i.dataset.campo;
      s.equip[id] = s.equip[id] || {};
      s.equip[id][campo] = campo === "refino"
        ? (i.value === "" ? "" : clamp(i.value, 0, 20))
        : i.value;
      salvar();
    };
  });
}
