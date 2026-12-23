# Arquitetura do projeto — Calculadora de Builds (todas as classes)

> Regra definida pelo Brunno em 23/12/2026: **nada de monólito em um único `index.html`**.
> O projeto é modularizado em subpastas, separando JavaScript, CSS e navegação de páginas,
> e os **dados ficam numa base de dados própria** (arquivos JSON), separados da lógica do programa.
> Motivo: classes, skills/magias e equipamentos hardcoded no código deixam o programa pesado
> e difícil de escalar. Com a base separada, atualizar um dado é editar o JSON — sem mexer no código.

## Estrutura de pastas

```
ragnarok-calculadora-classes/
├── index.html                  ← só a casca da página (HTML), chama o CSS e o JS
├── css/
│   └── estilo.css              ← todo o visual (cores, layout, celular)
├── js/
│   ├── app.js                  ← navegação (seletor/busca de classe), estado e telas
│   ├── calculadora.js          ← fórmulas: pontos, custo de atributo, resultados estimados
│   ├── equipamentos.js         ← janela de equipamentos (sprite + slots)
│   └── dados.js                ← carregamento da base de dados (fetch dos JSONs)
├── data/                       ← BASE DE DADOS (é aqui que ficam classes, skills e itens)
│   ├── classes.json            ← linhas de evolução, etapas e sprites de cada classe
│   ├── skills.json             ← skills/magias por etapa: nome, nível máximo, pré-requisitos, pontos
│   ├── equipamentos.json       ← estrutura da janela de equipamentos (slots e campos)
│   └── regras.json             ← regras numéricas: atributos, talentos, tetos, pontos iniciais
├── _backup/
│   └── index-monolito-v1.html  ← cópia do arquivo antigo (antes da refatoração), só segurança
└── README-ARQUITETURA.md       ← este arquivo
```

Não existe pasta `pages/` porque a calculadora é uma **página única** (SPA): a navegação é a
troca de classe no seletor e a busca, sem recarregar a página. Isso está documentado no topo do
`js/app.js`. Se um dia o projeto ganhar páginas separadas de verdade, elas nascem numa pasta
`pages/` e a navegação continua no `js/app.js`.

## Onde mexer para cada coisa

| Quero… | Mexo em… |
|---|---|
| Corrigir/adicionar uma classe ou sprite | `data/classes.json` |
| Corrigir/adicionar uma skill, máximo ou pré-requisito | `data/skills.json` |
| Mudar slot/campo da janela de equipamentos | `data/equipamentos.json` |
| Ajustar teto, pontos iniciais ou regra de talento | `data/regras.json` |
| Mudar uma fórmula (ATQ, conjuração, custo…) | `js/calculadora.js` |
| Mudar a tela, o seletor ou o comportamento | `js/app.js` |
| Mudar a janela de equipamentos | `js/equipamentos.js` |
| Mudar o visual | `css/estilo.css` |

## Como a base de dados é carregada

Ao abrir, o `js/dados.js` baixa os quatro JSONs da pasta `data/` com `fetch` e entrega tudo
pronto para o resto do programa. Isso funciona no **GitHub Pages**. Se algum arquivo não
carregar, a página mostra uma mensagem de erro clara em vez de quebrar em silêncio.

⚠️ Abrindo o `index.html` direto do computador (endereço `file://`), o navegador **bloqueia**
a leitura dos JSONs. Para testar localmente, sirva a pasta com um servidor simples, por exemplo:

```
python3 -m http.server
```

e abra `http://localhost:8000`.

## De onde vieram os dados

- **bROWiki** — classes, atributos, talentos, páginas das classes e skills (consultada em 23/12/2026).
- **iRO Wiki** — árvores e pré-requisitos de skills.
- **Notícias do Ragnarok LATAM** (maio/julho de 2026) — disponibilidade das Classes 4 e expandidas.
- **Sprites** — arquivos públicos da bROWiki. Ragnarok Online © Gravity.

Cada JSON também carrega essa informação no campo `_meta`, junto com o formato do arquivo.

## Como atualizar a base no futuro

1. Edite o JSON correspondente na pasta `data/` (respeitando o formato descrito no `_meta` dele).
2. Confira se o JSON continua válido (sem vírgula sobrando etc.).
3. Publique no fluxo combinado: branch → merge → GitHub Pages atualizado.

Nenhum passo exige mexer no JavaScript — essa é a vantagem de separar dado de código.
