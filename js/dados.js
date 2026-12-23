// Carregamento da base de dados (data/*.json).
// Os dados (classes, skills, equipamentos e regras) vivem nos arquivos JSON,
// separados do código: para atualizar a base, edite o JSON — sem mexer no JS.
// Fontes dos dados: bROWiki, iRO Wiki e notícias do Ragnarok LATAM (ver _meta nos JSONs).

const ARQUIVOS = {
  classes: "data/classes.json",
  skills: "data/skills.json",
  equipamentos: "data/equipamentos.json",
  regras: "data/regras.json",
};

async function baixarJSON(caminho) {
  const resposta = await fetch(caminho);
  if (!resposta.ok) {
    throw new Error(`não consegui baixar ${caminho} (HTTP ${resposta.status})`);
  }
  return resposta.json();
}

export async function carregarBaseDeDados() {
  const [classes, skills, equipamentos, regras] = await Promise.all([
    baixarJSON(ARQUIVOS.classes),
    baixarJSON(ARQUIVOS.skills),
    baixarJSON(ARQUIVOS.equipamentos),
    baixarJSON(ARQUIVOS.regras),
  ]);

  // Normaliza para o formato que o restante do programa usa.
  return {
    LINES: classes.linhas,
    STAGE_META: classes.etapas,
    SKILLS: skills.etapas,
    SLOTS: equipamentos.slots.map((s) => [s.id, s.nome, s.icone]),
    STATS: regras.atributos,
    TRAITS: regras.talentos.map((t) => [t.id, t.nome]),
    REGRAS: regras,
  };
}

export function mostrarErroDeCarregamento(elemento, erro) {
  elemento.innerHTML = `<div class="janela"><div class="titulo"><span>⚠️ Erro</span></div><div class="corpo">
    <h2>Não consegui carregar a base de dados</h2>
    <p class="meta">A calculadora precisa dos arquivos da pasta <b>data/</b>
    (classes.json, skills.json, equipamentos.json e regras.json) e eles não carregaram.</p>
    <p class="meta">Detalhe do erro: ${String(erro && erro.message ? erro.message : erro)}</p>
    <p class="meta">Se você abriu o arquivo direto do computador (file://), o navegador bloqueia a leitura dos JSONs.
    Abra pelo GitHub Pages ou por um servidor local (ex.: <b>python3 -m http.server</b> na pasta do projeto) e recarregue a página.</p>
  </div></div>`;
}
