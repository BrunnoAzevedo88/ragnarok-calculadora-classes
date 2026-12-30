// Carregamento da base de dados (data/*.json).
// Os dados (classes, skills, equipamentos, cartas, encantamentos e regras)
// vivem nos arquivos JSON, separados do código: para atualizar a base,
// edite o JSON — sem mexer no JS.
// Fontes dos dados: bROWiki, iRO Wiki e notícias do Ragnarok LATAM (ver _meta nos JSONs).

const ARQUIVOS = {
  classes: "data/classes.json",
  skills: "data/skills.json",
  equipamentos: "data/equipamentos.json",
  itens: "data/itens-equipamentos.json",
  cartas: "data/cartas.json",
  encantamentos: "data/encantamentos.json",
  regras: "data/regras.json",
  bonus: "data/bonus.json",
};

async function baixarJSON(caminho) {
  const resposta = await fetch(caminho);
  if (!resposta.ok) {
    throw new Error(`não consegui baixar ${caminho} (HTTP ${resposta.status})`);
  }
  return resposta.json();
}

// Acessório 1 e 2 compartilham a mesma lista da base ("acessorio").
const slotBase = (id) => (id === "acessorio1" || id === "acessorio2" ? "acessorio" : id);
// Cartas são separadas pela peça onde encaixam: cabeça (topo/meio/baixo
// usam a mesma lista "topo" da base), armadura, arma, escudo, capa,
// calçado e acessório. Assim, carta de armadura nunca aparece no
// acessório, e carta de cabeça aparece nos três slots de cabeça.
const slotCartaBase = (id) =>
  id === "meio" || id === "baixo" ? "topo" : slotBase(id);

export async function carregarBaseDeDados() {
  const [classes, skills, equipamentos, itens, cartas, encantamentos, regras] = await Promise.all([
    baixarJSON(ARQUIVOS.classes),
    baixarJSON(ARQUIVOS.skills),
    baixarJSON(ARQUIVOS.equipamentos),
    baixarJSON(ARQUIVOS.itens),
    baixarJSON(ARQUIVOS.cartas),
    baixarJSON(ARQUIVOS.encantamentos),
    baixarJSON(ARQUIVOS.regras),
  ]);

  // Bônus de equipamentos (data/bonus.json): se falhar, a calculadora abre
  // sem bônus (tudo zero) em vez de derrubar o resto; o erro fica registrado
  // em BONUS_ERRO para a interface avisar.
  let bonus = { equipamentos: {}, cartas: {}, encantamentos: {} };
  let bonusErro = "";
  try {
    const b = await baixarJSON(ARQUIVOS.bonus);
    bonus = {
      equipamentos: b.equipamentos || {},
      cartas: b.cartas || {},
      encantamentos: b.encantamentos || {},
      _meta: b._meta || {},
    };
  } catch (erro) {
    bonusErro = String(erro && erro.message ? erro.message : erro);
  }

  const encantos = [];
  (encantamentos.grupos || []).forEach((g) =>
    (g.itens || []).forEach((i) => encantos.push({ ...i, grupo: g.grupo })));

  // Normaliza para o formato que o restante do programa usa.
  return {
    LINES: classes.linhas,
    STAGE_META: classes.etapas,
    SKILLS: skills.etapas,
    SLOTS: equipamentos.slots.map((s) => [s.id, s.nome, s.icone]),
    STATS: regras.atributos,
    TRAITS: regras.talentos.map((t) => [t.id, t.nome]),
    REGRAS: regras,
    ITENS: itens,
    CARTAS: cartas,
    ENCANTAMENTOS: encantamentos,
    BONUS: bonus,
    BONUS_ERRO: bonusErro,
    // Bônus cadastrado pelo nome exato (undefined = não cadastrado = soma 0).
    bonusEquipamento: (nome) => bonus.equipamentos[nome],
    bonusCarta: (nome) => bonus.cartas[nome],
    // "H-Neutral" é o nome antigo (inglês) do H-Neutro, traduzido em
    // 30/12/2026; build salva antiga continua encontrando o bônus.
    bonusEncantamento: (nome) => bonus.encantamentos[nome === "H-Neutral" ? "H-Neutro" : nome],
    itensDoSlot: (id) => (itens.slots && itens.slots[slotBase(id)]) || [],
    cartasDoSlot: (id) => (cartas.slots && cartas.slots[slotCartaBase(id)]) || [],
    encantamentosDoSlot: (id) => {
      const base = slotBase(id);
      return encantos.filter((e) => !e.slots || !e.slots.length || e.slots.includes(base));
    },
  };
}

export function mostrarErroDeCarregamento(elemento, erro) {
  elemento.innerHTML = `<div class="janela"><div class="titulo"><span>⚠️ Erro</span></div><div class="corpo">
    <h2>Não consegui carregar a base de dados</h2>
    <p class="meta">A calculadora precisa dos arquivos da pasta <b>data/</b>
    (classes.json, skills.json, equipamentos.json, itens-equipamentos.json, cartas.json,
    encantamentos.json e regras.json) e eles não carregaram.</p>
    <p class="meta">Detalhe do erro: ${String(erro && erro.message ? erro.message : erro)}</p>
    <p class="meta">Se você abriu o arquivo direto do computador (file://), o navegador bloqueia a leitura dos JSONs.
    Abra pelo GitHub Pages ou por um servidor local (ex.: <b>python3 -m http.server</b> na pasta do projeto) e recarregue a página.</p>
  </div></div>`;
}
