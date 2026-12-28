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
│   ├── itens-equipamentos.json ← base de equipamentos por slot, com sprite (img) de cada item
│   ├── cartas.json             ← base de cartas por slot onde encaixam
│   ├── encantamentos.json      ← base de encantamentos/módulos por grupo e slot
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
| Adicionar equipamento à busca (com sprite) | `data/itens-equipamentos.json` |
| Adicionar carta à busca | `data/cartas.json` |
| Adicionar encantamento/módulo à busca | `data/encantamentos.json` |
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


## Busca de equipamentos, cartas e encantamentos (23/12/2026)

Pedido do Brunno: em vez de digitar o nome (nem todo mundo sabe o nome do
equipamento), a pessoa **seleciona** a partir da base de dados. Na janela de
Equipamentos, cada slot tem busca com autocomplete:

- **Equipamento**: digitar parte do nome filtra `data/itens-equipamentos.json`
  (555 itens por slot, coletados da bROWiki e guias do LATAM em 23/12/2026);
  clicar seleciona. A **sprite do item** (campo `img`, padrão Divine Pride por
  ID do item) aparece na lista de busca e no slot equipado; item sem ID
  confirmado mostra placeholder.
- **Carta**: busca em `data/cartas.json` (270 cartas), filtrando pelas que
  encaixam naquele slot.
- **Encantamento/módulo**: campo próprio por slot, busca em
  `data/encantamentos.json` (437 encantamentos: módulos Ilusión, automódulos
  Automatron, Botas Temporais, Malangdo, Mora, Diadema Temporal, Ilusionais,
  Essências de Morroc etc.), filtrando pelos que encaixam no slot.
- **Texto livre continua valendo** como reserva, se o item não estiver na base.
- A base **não é a lista completa do jogo**: é a cobertura ampla dos itens
  relevantes/atuais. Para expandir, é só adicionar o item no JSON do slot/grupo
  (instruções no `_meta` de cada arquivo) — sem mexer no código.

## Tela de Equipamentos nas posições do jogo (28/12/2026)

Pedido do Brunno com print da janela de equipamentos do Ragnarok: os itens
ficam **nas posições do jogo**, em duas listas laterais com a sprite grande
da classe no centro (nome da classe e nível embaixo):

- **Coluna esquerda** (de cima para baixo): Topo, Baixo, Arma, Capa,
  Acessório 1.
- **Coluna direita** (de cima para baixo): Meio, Armadura, Escudo, Calçado,
  Acessório 2.
- Cada linha mostra a sprite do item, o nome com refino (ex.: "+10 Colete
  Ilusión B") e, embaixo, carta e encantamento/módulo. Slot vazio aparece
  apagado (ex.: "Topo — vazio").
- **Clicar num slot** abre a janelinha de busca/seleção da base
  (equipamento, carta, encantamento/módulo e refino), igual à busca descrita
  acima; fechar volta para a lista. As posições ficam em `POSICOES`, no topo
  de `js/equipamentos.js`.
- A aba **Título** foi desconsiderada pelo Brunno (não existe na calculadora).
- A aba **Especial** (itens visuais) é **plano futuro**: será adicionada
  depois, com sua própria base de visuais; nesta versão ela não é exibida.

## Sprite da classe: troca de fonte (28/12/2026)

O Brunno reportou que os sprites das classes pararam de aparecer. Causa: a
bROWiki (`Especial:FilePath`) passou a responder **403** (desafio Cloudflare /
bloqueio de hotlink), então a imagem não carregava nem no cabeçalho nem no
centro da janela de Equipamentos.

Correção: os sprites agora vêm do serviço público
`assets.latam-tools.com.br` (projeto ragassets), por **ID da classe** — campo
`jobId` de cada etapa em `data/classes.json` (linhas femininas
Cigana/Musa/Diva/Oboro/Shiranui têm `spriteGenero: "female"`, pois o sprite
masculino delas não existe). A URL modelo fica em `data/regras.json`
(`spriteClasseUrl`) e a montagem em `js/sprites.js`, com cadeia de reserva:
fonte nova → arquivo antigo da bROWiki (campo `sprite`) → placeholder com a
inicial da classe. Cobertura conferida em 28/12/2026: **65/65 etapas**
respondendo PNG. O CSS fixa a altura do sprite (o PNG da fonte é pequeno,
~40x95) para ele aparecer grande no centro, sem distorcer.
