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
│   └── estilo.css              ← visual estilo janela do RO clássico (texturas CSS, botões, celular)
├── js/
│   ├── app.js                  ← navegação por botões/telas, estado e telas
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

Não existe pasta `pages/` porque a calculadora é uma **página única** (SPA), sem recarregar.

## Navegação por botões e telas (redesenho de 23/12/2026)

Pedido do Brunno: nada de tudo empilhado numa página só. A página tem:

- **Janela do personagem** sempre visível no topo: sprite, busca e seletor de classe e o
  caminho de evolução. Trocar de classe mantém a tela atual e não perde estado.
- **Menu de botões estilo jogo** (fixo no topo ao rolar): **📊 Atributos** (atributos, talentos
  e resultados estimados), **✨ Habilidades** (skills por etapa) e **🛡️ Equipamentos** (janela
  de equipamentos com sprite e slots). Cada botão abre sua tela e esconde as outras; o botão
  da tela atual fica destacado em azul.
- **Visual estilo Ragnarok Online clássico**, todo em `css/estilo.css`: janelas bege
  texturizadas com moldura, barra de título azul/cinza, botões com relevo e fundo que remete
  ao cenário do jogo — só com gradientes/padrões CSS, sem imagem externa que possa quebrar.
  Tamanhos pensados para celular e desktop, com botões grandes para toque.

Para mudar cores, texturas, tamanhos ou o estilo das janelas/botões, mexa só em
`css/estilo.css`. Para mudar quais telas existem ou o comportamento dos botões, mexa em
`js/app.js` (função `trocarTela`) e nos botões do `index.html`.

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

## Janelas compactas e ícones de skills (23/12/2026)

Para diminuir o scrolling, as telas viraram janelas compactas estilo jogo:
atributos em grade de status, habilidades em grade de ícones com abas por
etapa e rolagem interna da própria janela, e equipamentos com a sprite no
centro e os slots ao redor. O ícone de cada skill é o 5º campo de cada
skill em `data/skills.json` (nome do arquivo na bROWiki, padrão
`I_<Nome da skill>.png`); se o arquivo não existir lá, aparece um
placeholder com a inicial da skill, sem quebrar o layout.
