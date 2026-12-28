// Sprite da classe (cabeçalho do personagem e centro da janela de
// Equipamentos).
//
// Causa do sumiço em 28/12/2026: os sprites vinham da bROWiki
// (Especial:FilePath), que passou a responder 403 (desafio Cloudflare /
// bloqueio de hotlink) — a imagem não carregava e caía no placeholder.
// Fonte atual: serviço público de sprites do Ragnarok LATAM
// (assets.latam-tools.com.br, projeto ragassets), por ID da classe
// (campo "jobId" de cada etapa em data/classes.json; linhas femininas
// Cigana/Musa/Diva/Oboro/Shiranui usam "spriteGenero": "female", pois o
// sprite masculino dessas classes não existe e retorna erro).
// Cobertura conferida em 28/12/2026: 65/65 etapas respondendo PNG.
// Se essa fonte falhar, tenta o arquivo antigo da bROWiki (campo "sprite")
// e, por último, mostra placeholder com a inicial da classe.
import { esc } from "./calculadora.js";

export function urlSpriteClasse(db, meta) {
  if (!meta || meta.jobId == null || !db.REGRAS.spriteClasseUrl) return "";
  let url = db.REGRAS.spriteClasseUrl.replace("{job}", encodeURIComponent(meta.jobId));
  if (meta.spriteGenero) url += "&gender=" + encodeURIComponent(meta.spriteGenero);
  return url;
}

export function urlSpriteReserva(db, meta) {
  if (!meta || !meta.sprite || !db.REGRAS.spriteBaseUrl) return "";
  return db.REGRAS.spriteBaseUrl + encodeURIComponent(meta.sprite);
}

// <img> do sprite com cadeia de reserva: fonte atual → bROWiki → placeholder.
export function htmlSpriteClasse(db, meta) {
  const principal = urlSpriteClasse(db, meta);
  const reserva = urlSpriteReserva(db, meta);
  const inicial = esc((meta.nome || "?")[0]);
  if (!principal && !reserva) return `<div class="ph">${inicial}</div>`;
  const src = principal || reserva;
  const reservaAttr = principal && reserva ? ` data-reserva="${esc(reserva)}"` : "";
  return `<img class="sprite-classe" src="${esc(src)}" alt="Sprite de ${esc(meta.nome)}"${reservaAttr} onerror="if(this.dataset.reserva){this.src=this.dataset.reserva;delete this.dataset.reserva}else{this.outerHTML='<div class=\\'ph\\'>${inicial}</div>'}">`;
}
