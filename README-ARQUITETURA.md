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
│   ├── bonus.json              ← bônus estruturados de equipamentos/cartas/encantamentos (por nome exato)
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
| Corrigir/adicionar bônus de um item, carta ou encantamento | `data/bonus.json` |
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
  (959 itens por slot, coletados da bROWiki/Divine Pride com critério só-LATAM; base inicial em 23/12/2026 e expansão em 28/12/2026);
  clicar seleciona. A **sprite do item** (campo `img`, padrão Divine Pride por
  ID do item) aparece na lista de busca e no slot equipado; item sem ID
  confirmado mostra placeholder.
- **Carta**: busca em `data/cartas.json` (270 cartas), filtrando pelas que
  encaixam naquele slot.
- **Encantamento/módulo**: três campos por slot (Encant. 2, 3 e 4; ver
  seção própria no fim), busca em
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
  Ilusión B") e, embaixo, os chips de refino/carta/encantamentos. Slot vazio aparece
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

## Bônus de equipamentos nos cálculos (28/12/2026)

Autorizado pelo Brunno em 28/12/2026, com o **Divine Pride**
(https://www.divine-pride.net/, páginas públicas dos itens) como database de
referência junto da **bROWiki** (e iRO Wiki/MuhRO/ChronoRO para Invernal,
Botas Temporais, Éden e Grácil). Os bônus vivem num arquivo **novo e
separado**, `data/bonus.json`, indexado pelo **nome exato** usado nas outras
bases — assim a frente de sprites pode editar `img`/`id` em
`itens-equipamentos.json`/`cartas.json` sem conflitar com os bônus.

### Estrutura do `bonus.json`

```json
{
  "_meta": { "fontes": [...], "convencoes": [...], "cobertura": {...}, "limitacoes": [...] },
  "equipamentos":  { "<nome exato>": { ...bônus... } },
  "cartas":        { "<nome exato>": { ...bônus... } },
  "encantamentos": { "<nome exato>": { ...bônus... } }
}
```

Bônus (só chaves com valor confirmado; percentuais são números, ex.: `5` =
+5%; `conjVariavelPct`/`posConjPct` **negativos = redução**):
`attr` (FOR/AGI/VIT/INT/DES/SOR), `talentos` (POD/STA/SAB/FEI/CON/CRV),
`atq`, `atqPct`, `atqm`, `atqmPct`, `def`, `defm`, `hp`, `hpPct`, `sp`,
`spPct`, `precisao`, `esquiva`, `critico`, `aspd`, `aspdPct`,
`conjVariavelPct`, `conjFixaSeg`, `posConjPct`, `danoFisicoPct`,
`danoMagicoPct`, `resistencia` (por propriedade), `porRefino` (+
`porRefinoCada`, ex.: "+10 a cada 2 refinos"), `refinoMinimo`
(`{"7": {...}}` = extra a partir do +7), `conjunto`
(`{nome, pecas:[nomes exatos], bonus}`, objeto ou lista) e `nota` (o que não
foi estruturado). Extensões documentadas no `_meta`: `porNivel`/`nivelMinimo`
(Éden) e `porAtributoBase`/`atributoBaseMinimo` (cartas de capa, Botas
Temporais). Campo `fonte` opcional por item.

### Como entra no cálculo

- `js/dados.js` carrega `data/bonus.json`; se falhar, a calculadora abre sem
  bônus e avisa na tela (não derruba o resto).
- `js/calculadora.js` ganhou `somarBonus(equip, bonusDb, {nivel, attrBase})`:
  soma item + carta + os três encantamentos de cada slot (encantamento usa
  o refino do slot) + conjuntos completos, sem duplicar conjunto definido em mais de
  uma peça. Item equipado sem entrada no `bonus.json` soma **0** e volta em
  `naoCadastrados`.
- `derivados(stageId, s, bonus?)`: sem o 3º argumento, comportamento antigo
  (só status). Com bônus, atributos/talentos efetivos = base + bônus (a base
  continua valendo para pontos e tetos) e ATQ/ATQM/HP/SP incorporam fixos e
  %, precisão/esquiva/crítico somam os fixos, ASPD soma `aspd`/`aspdPct` com
  teto 193 e a conjuração variável combina status e equipamento. Linhas
  extras mostram DEF/DEFM de equipamentos, conjuração fixa, pós-conjuração,
  dano físico/mágico % e resistências quando existem.
- Interface: a tela de Atributos mostra base + bônus em verde (ex.: "INT 120
  +15"), os resultados passam a ser "status + equipamentos" quando há algo
  equipado, conjuntos ativos são listados, e o que não tem bônus cadastrado
  (ou só tem `nota`) aparece em aviso discreto — também no slot e no editor
  da janela de Equipamentos ("bônus não cadastrado").
- **Salvamento**: mesma chave de `localStorage`; o formato por slot ganhou
  a lista `encantamentos` (ver migração na seção de chips no fim) e builds
  antigas carregam migrando sem perder nada.

### Cobertura (28/12/2026)

| Base | Com bônus estruturado | Só nota (soma 0) | Total |
|---|---|---|---|
| Equipamentos | 171 | 109 | 959 |
| Cartas | 52 | 95 | 270 |
| Encantamentos (nomes únicos) | 96 | 140 | 367 (437 entradas com repetições entre grupos) |

Completos ou quase: conjuntos Ilusión A/B e Automatron A/B (colete, motor,
perna, soquete, turbina), Módulos Ilusión, Automódulos, Éden e Éden II,
Grácil (capa/bota/anel + trajes Prótons e Meteórico), Lobo Cinzento
(armaduras/anel), Invernal (6 peças), Botas Temporais e Desconhecidas,
armas OS confirmadas e as cartas das builds do Brunno (Agav, Antigo Livro
Danificado, Verit do Pesadelo, Grimório Errante, Elvira, Mavka, Khalitzburg
Mutante) + clássicas de raça/elemento/tamanho/atributo.

### Limitações honestas

- **Nunca inventamos número**: sem valor confirmado na fonte, o item fica sem
  entrada (soma 0, com aviso) ou só com `nota`. A maioria das 435 armas e dos
  trajes Grácil de classe ainda está assim.
- Bônus aleatórios (moduladores de armas OS etc.) não são estruturados:
  variam de item para item.
- Proc temporário (+200 de atributo, módulos L-*/F-*), dano de habilidade
  específica (automódulos H-*, armas Fides), dano/resistência por
  raça/elemento/tamanho, cura e conversão ficam em `nota`, sem somar.
- Conjuntos por soma de refinos (Grácil) e bônus por grau (grade) não são
  estruturados.
- DEF/DEFM exibidas são só as dos equipamentos (a defesa suave de VIT/INT
  não é estimada). HP/SP continuam estimativas da fórmula existente.
- Alguns encantamentos clássicos sem valor confirmado nesta coleta ficaram
  de fora (Pedra de Encantamento 2/3, Pedra de Crítico, Fatal 1–3, Super
  Força e similares, Joias/Insígnias Temporais, Essências de Morroc, Runas
  Ilusionais) — é só adicionar a entrada no `bonus.json` quando confirmar.


## Sprites de itens e cartas (28/12/2026)

Com o Divine Pride (https://www.divine-pride.net/) como database de referência indicada pelo Brunno, junto da bROWiki, os IDs/sprites faltantes foram confirmados item a item (nenhum ID inventado; URLs testadas 528/528): **equipamentos 468/555** com sprite (87 sem ID confirmado mantêm placeholder — genéricos sem ID único, como Diadema Temporal só por classe, e itens sem correspondente localizável) e **cartas 267/270** com sprite, exibido na busca/seleção da carta. O mapa completo com fonte por item ficou em `rascunhos/mapa-sprites.json` (não publicado).


## Expansão da base só com itens do LATAM (28/12/2026)

Pedido do Brunno: ainda faltavam muitos equipamentos (nome e sprite) e, na
pesquisa do Divine Pride, o foco é **apenas equipamentos disponíveis no
LATAM**. Critério aplicado: item só entra com disponibilidade no LATAM
confirmada (Divine Pride com servidor LATAM e/ou bROWiki, nome em português
como no servidor); sem confirmação, fica fora — melhor faltar que entrar item
de outro servidor. Nenhum ID inventado.

Resultado: **342 equipamentos novos** (base de 555 → **897**), todos com
sprite confirmada e URL testada com requisição real:

| Slot | Antes | Novos | Total | Com sprite |
|---|---|---|---|---|
| Topo | 43 | 32 | 75 | 60 |
| Meio | 25 | 1 | 26 | 8 |
| Baixo | 22 | 3 | 25 | 7 |
| Armadura | 67 | 21 | 88 | 85 |
| Arma | 250 | 185 | 435 | 432 |
| Escudo | 16 | 5 | 21 | 19 |
| Capa | 37 | 17 | 54 | 50 |
| Calçado | 42 | 28 | 70 | 64 |
| Acessório | 53 | 50 | 103 | 97 |
| **Total** | **555** | **342** | **897** | **822** |

Entraram, entre outros: armas Ancestrais/Primordiais/Primordial-LT, Cinzas e
Cinzas-AD, OSAD, Iniciais e Ilusionais; Relíquias de Mora, Schmidt, Ecosfera
nv. 230 e Botas Ambivalentes de classe 4; Diademas Temporais de classe,
Gáleas de Cinzas-LT e Elmo Ambivalente; Brasões de Schmidt, Thanatos
Profanos/Radiantes e escudos Ilusionais. Também foram preenchidos IDs/sprites
de 12 itens que já estavam na base sem ID e corrigida a entrada 28612
(Apocalipse Ilusional, livro; o machado Apocalíptico Ilusional é 620010).

Ressalvas registradas: Primordial-LT (36 armas) entraram pela bROWiki
(Reforma) e comércio no LATAM, sem flag LATAM no Divine Pride; Casaco de
Wolfchev confirmado por manutenção do LATAM, sem página no Divine Pride/
bROWiki. Itens antigos sem confirmação LATAM localizada foram **mantidos** e
listados para revisão do Brunno, sem remoção automática. Bônus estruturados
novos: 27 entradas em `data/bonus.json` (só valores confirmados). Levantamento
bruto por frente em `rascunhos/expansao-latam/` (não publicado).


## Equipamentos de apoio do evento Booster (28/12/2026)

Pedido do Brunno: faltavam os **equipamentos de apoio do evento Booster**
(Evento de Evolução). Fonte: bROWiki (página do evento, seção
"Equipamentos de Apoio") + Divine Pride (páginas dos itens, servidor LATAM).

Entraram **57 itens novos** (base de 897 → **954**, sprites 879/954):

- **37 armas de apoio** por classe (a Clava de Apoio Químico já estava na
  base; são 38 no total, 2 por classe 3/expandida), nível requerido 100,
  obtidas no Comerciante do Centro de Apoio (prt_in 40 95) por 1x Ticket de
  Armas de Apoio. Bônus estruturados de 34 delas (ATQ base, ATQ/ATQM %,
  por refino, por nível até 195 e marcos +9/+11 genéricos); dano de
  habilidade/elemento/tamanho e bônus por nível de habilidade ficam em
  `nota`. Maça de Apoio Mecânico, Clava de Apoio Químico, Espada de Apoio
  Botânico e Katar de Apoio Crítico ficaram só com `nota` (limite de
  requisições do Divine Pride na coleta).
- **10 peças (Apoio) Ilusión** (colete/motor/perna/turbina/soquete A e B,
  nível 130, 1x Ticket de Ilusión) e **10 peças (Apoio) Automatron**
  (nível 160, 1x Ticket de Automatron), com bônus iguais aos das versões
  normais conferidos no Divine Pride (acessórios Ilusión: Turbina A/B =
  ATQ +5%, Soquete A/B = ATQM +5%). Perna Automatron B e Turbinas/Soquetes
  Automatron de apoio ficaram só com `nota` pelo mesmo limite.
- Mecânica registrada, sem cálculo inventado: armas de apoio encantam pela
  Lenore (slot 4: 180 Moedas de Apoio; slot 3: 80) e refinam com Refinador
  de Apoio +13; Ilusión/Automatron de apoio refinam com cubos próprios e
  recebem os mesmos módulos das versões normais (slot 4 → 3 → 2, sem reset).
- **Manoplas Sombrias de Apoio ficaram fora**: são equipamento sombrio
  (aba Especial), e a calculadora ainda não tem slots sombrios/Especial —
  entram quando essa aba for feita.

## Cachecóis, Máscara Dínamo e meio/baixo (28/12/2026)

Pedido do Brunno: faltavam os **cachecóis, a Máscara Dínamo e os de apoio**
dessa categoria. Fontes: Divine Pride (servidor LATAM), bROWiki (Evento de
Evolução/Booster), oficial LATAM e print do Brunno do Divine Pride.

Entraram **5 itens novos** (base de 954 → **959**, sprites 917/959) e
**33 itens de meio/baixo ganharam ID/sprite** que faltava:

- **Cachecol de Apoio A/B/C** (420153/420154/420155, **baixo**, nível 130) do
  Booster: A conjuração variável -3% + dano físico +5%; B variável -3% +
  dano mágico +5%; C CRIT +3 (dano crítico +5% em nota). A caixa
  "Cachecol de Apoio Selecionável" (101457) é consumível, não equipável —
  fora dos slots.
- **Máscara Dínamo A/B/C** (410018/410019/410020, **meio**, [1], nível 130):
  A pós-conjuração -8%, B variável -8%, C ASPD +8%. A e B já estavam na
  base sem ID/sprite; C é nova. Caixa "Máscaras Dínamo Selecionáveis"
  (101456) também é consumível, fora dos slots. Busca por "apoio",
  "booster" ou "dinamo" encontra os seis (campo `alias`).
- **Cachecol Físico de Schmidt** (420748, baixo, novo) e **Cachecol Mágico
  de Schmidt** (420749, baixo — corrigido de "Schmid" e movido de meio
  para baixo), com conjuntos com os Brasões de Schmidt estruturados onde
  confirmado. **Cachecol Camuflado** (420110) ganhou ID/sprite e bônus por
  nível.
- Sprites: cada variante tem **ícone próprio por ID** (cores diferentes,
  hashes distintos conferidos em 28/12/2026); o visual/modelo no
  personagem é o mesmo dentro da família de cachecol/máscara — por isso
  cada uma usa a `img` do seu ID, sem compartilhar arquivo.
- Meio/baixo completados (ID/sprite testados): Cesta de Mascotes, Chip de
  Batalha, Diadema Profano/Radiante, Fones COR, Óculos e variantes, Selo
  de Loki, Tapa-Olho Cósmico, Balão de Poring (renomeado da família),
  Brotos Temporais, CD Antiquado, Familiar de Combate, Lenço Infame,
  Presas Vampíricas, Rabo de Gato, Vacina da Cura etc. **Olho da Cecil**
  (19111) é **topo**, movido de meio. Meio ficou 24/25 com sprite e baixo
  28/30.
- Sem confirmação (continuam placeholder, sem ID inventado): Pedra
  Flutuante Mágica (meio), Drainiliar de Combate e Nadadeiras Verdes
  (baixo; esta provavelmente é meio). Cachecol da República e Rainbow
  Scarf não entraram: presença/nome no LATAM não confirmados. Pena de
  Águia = 420030 é identificação provável, a validar no cliente.
- Levantamentos brutos em `rascunhos/cachecois-latam.json`,
  `rascunhos/dinamo-apoio-latam.json` e
  `rascunhos/meio-baixo-sem-sprite.json` (não publicados).

### Armas de uma e duas mãos — escudo travado (28/12/2026)

Decisão do Brunno: **arma de duas mãos usa os slots de arma e escudo**,
igual ao jogo — trava o escudo.

- Campo `maos` (1 ou 2) em **470 das 472 armas** de
  `data/itens-equipamentos.json`: **271 de uma mão, 199 de duas mãos**.
  Confirmado no Divine Pride/bROWiki: o prefixo do ID codifica o subtipo
  (500/510/520/530/540/550/560/570/580/590 = uma mão;
  600/610/620/630/640/650/700/800/810/820/830/840 = duas mãos), tipos
  sempre de duas mãos (arco, katar, huuma e armas de fogo, **incluindo
  pistola/revólver**) e sempre de uma mão (adaga, livro, soqueira,
  **instrumento e chicote**, maça), com as exceções de ID antigo conferidas
  item a item (ex.: Claymore/Grande Espada = 2; Bardiche Ilusional = 1;
  Blasti-OS = machado de duas mãos; Kuroiro-OS = adaga).
- Incertos sem `maos` (não presumidos): **Lâmina Azulada** e **Tufão**
  (sem ID/fonte localizada) — não travam o escudo até confirmar. Prováveis
  por inferência forte: Bastão Inicial (2), Cajado/Espada/Lança Inicial (1),
  Sabre Iluminado (1), Injetor Acoplável (1).
- Interface (`js/equipamentos.js`): equipar arma de duas mãos **limpa o
  escudo equipado** e, igual ao jogo, o slot Escudo **repete o mesmo
  equipamento** (sprite, nome e refino), com subtítulo discreto
  "🔒 duas mãos · ocupa arma + escudo" e clique desabilitado — é só
  exibição, o bônus da arma **não conta em dobro**. Trocar para uma mão ou
  tirar a arma destrava (o escudo limpo não ressuscita). Build antiga salva
  com escudo + arma de duas mãos: mostra a arma repetida e o escudo
  **não conta bônus/conjunto** (`equipEfetivo`, usado em `js/app.js`) e a
  tela de Atributos avisa, sem apagar a build. A busca e a linha da arma
  mostram "uma mão"/"duas mãos".
- **Dual wield** (Sicário, Renegada etc. com duas armas) fica para depois;
  nada foi implementado para a mão esquerda além do escudo.

## Chips de refino, carta e encantamentos por slot (28/12/2026)

Pedido do Brunno com print do simulador de dano
(https://simulador.latam-tools.com.br/#/): cada equipamento mostra, como
na imagem, **refino, carta e os slots de encantamento**.

- **Linha do slot**: chips discretos estilo jogo embaixo do nome —
  `+refino`, `Carta`, `Encant. 2`, `Encant. 3`, `Encant. 4` (o slot 1 é a
  carta, como no jogo). Preenchido mostra nome curto (carta com sprite,
  nome inteiro no `title`); vazio fica apagado com o rótulo. Chips quebram
  de linha de forma controlada e encolhem no celular, sem poluir as
  colunas. A arma de duas mãos repetida no Escudo mostra os mesmos chips —
  só exibição, bônus nenhum conta em dobro.
- **Estado/migração**: cada slot guarda
  `{nome, refino, carta, encantamentos: [enc2, enc3, enc4], img}`, na
  **mesma chave** de `localStorage`. Build antiga com o campo único
  `encantamento` migra na carga (`migrarEquip` em `js/equipamentos.js`,
  chamado em `js/app.js`) para a primeira posição livre (Encant. 2), o
  campo antigo é removido e `listaEncantamentos` (em `js/calculadora.js`)
  garante que legado + lista nova nunca contem em dobro.
- **Editor do slot**: carta e cada encantamento têm campo próprio com
  busca na base filtrada pelo slot e botão ✕ para limpar só aquele campo
  (limpar um não apaga os outros). Sistema conhecido pelo nome do item
  rotula os campos e põe os encantamentos do sistema primeiro nas
  sugestões: Ilusión → "Módulo 2/3/4", Automatron → "Automódulo 2/3/4",
  Botas/Diadema Temporal → grupo Temporal. Sem sistema conhecido, os três
  slots ficam livres — a base ainda não sabe quantos slots de encantamento
  cada um dos 959 itens tem de verdade, então nenhuma regra é inventada;
  só entram equipamentos já registrados na base LATAM atual.
- **Cálculo**: `somarBonus` soma carta + **os três encantamentos** de cada
  slot (cada um uma vez, com o refino do slot), junto de item e conjuntos.

## Seleção de equipamentos com tooltip de bônus (30/12/2026)

Pedido do Brunno (viu em vídeo e quer igual): a lista antiga de escolha
era cortada pelo limite da tela de equipamentos no fim da rolagem, e ele
quer ver os efeitos/atributos/bônus de cada item ao escolher, sem abrir
janela extra.

- **Janela de seleção separada**: clicar num slot abre um modal estilo
  janela do jogo por cima da tela de Equipamentos, com altura confortável
  e **rolagem só dentro da lista** (nada cortado). Busca no topo; fechar
  (✕, clique fora ou Esc) volta; escolher o item fecha a seleção e abre
  o editor daquele slot (carta, Encant. 2/3/4, refino). Texto livre
  continua valendo como reserva ("Usar … (texto livre)").
- **Filtro dentro da janela de cada slot**: a lista já vem só com itens
  daquele slot (armadura só armadura, acessório só acessório, topo/meio/
  baixo/capa/calçado/escudo idem). No slot **Arma**, botões filtram
  **Todas / Uma mão / Duas mãos** (campo `maos` da base: 271 de uma mão,
  199 de duas mãos) e também por **tipo de arma** (espada, cajado,
  arco...). Carta só lista cartas do slot; encantamento filtra por
  grupo, já abrindo no grupo do sistema do item quando conhecido
  (Ilusión/Automatron/Temporal), sem bloquear os demais. O botão ☰ nos
  campos do editor abre a mesma janela para carta/encantamento.
- **Tooltip flutuante de bônus**: passar o mouse sobre um item da seleção
  — equipamento, **carta ou encantamento/módulo** — mostra janelinha ao
  lado do cursor com sprite, nome, slot/tipo/mãos (ou grupo) e os
  efeitos de `data/bonus.json` em texto legível: atributos/talentos,
  ATQ/ATQM fixo e %, DEF/DEFM, HP/SP, precisão/esquiva/CRIT/ASPD,
  conjuração variável/fixa/pós, dano físico/mágico %, resistências,
  bônus por refino (incl. "a cada N refinos"), marcos de refino, por
  nível, por atributo base, conjuntos e a `nota` de efeitos não
  estruturados. Item sem bônus cadastrado mostra
  "Bônus não cadastrado na base (soma 0)" — nenhum número inventado.
  O tooltip reposiciona para nunca sair da tela, não captura o mouse
  (não trava a rolagem da lista nem o clique de escolher) e some ao
  rolar a lista. No **celular**, tocar no **ⓘ** de cada item mostra/
  esconde o mesmo tooltip sem equipar; tocar no item equipa.
- O tooltip também aparece no **equipamento já equipado** (hover/foco na
  linha do slot), nos **chips de carta/encantamentos** já equipados e
  nas sugestões de busca do editor — sempre o mesmo componente
  (`htmlTooltip`/`linhasBonus` em `js/equipamentos.js`).
- Nada mudou no estado: mesma chave de `localStorage`, migração de
  builds antigas intacta, arma de duas mãos repetindo no escudo sem
  duplicar bônus, base só LATAM (959 itens).

## Limpeza do tooltip e bônus do meta (30/12/2026, passos 1 e 2)

Ordem aprovada pelo Brunno a partir do checklist de bônus
(`rascunhos/checklist-bonus.json`, não publicado):

- **Passo 1 — tooltip limpo**: a fonte saiu da exibição (588 entradas
  mostravam); `fonte` e o novo `notaInterna` são campos internos de
  proveniência/bastidor do `bonus.json` e nunca aparecem na interface.
  Notas com texto de bastidor (221), repetindo efeito já estruturado
  (45) e descrições coladas longas (33) foram reescritas: a `nota`
  exibida é só efeito útil em pt-BR, sem repetir o estruturado.
- **Passo 1 — suspeitos LATAM**: genéricos removidos (Diadema Temporal
  sem classe; Elmo da Fé e Elmo da Fé II sem variante — a família
  entra por variante de classe). 25 suspeitos ganharam ID/sprite
  confirmados no LATAM (bROWiki/Divine Pride), 6 ficaram com ID
  provável e os inconclusivos (Nadadeiras Verdes, Traje de Atirador
  de Elite, Uniforme de Presidiário, Asas de Rudo, Bola de Ferro
  Ensanguentada, Pingente da Voragem, Orelhas de Kardui, Carta Verit
  Sombrio) foram mantidos marcados no campo interno
  `confirmacaoLatam` — sem prova de ausência, nada sai da base.
  Correções: Diadema do Grifo é **meio** (não topo); Símbolo da Magia
  é **Chapéu Símbolo da Magia** (19249); Perna Excelion
  22103 → **470373**; Pena de Águia ficou sem ID (420030 não
  confirmado); Carta Alma Penada 4210 → 4190; Carta Arquimaga
  Kathryne 4678 → 4365; Carta Ant Buyanne (4451) e Carta Cinzer
  (300218) confirmados. Base: **956 equipamentos** (947 com sprite),
  270 cartas (269 com sprite).
- **Passo 2 — bônus do meta**: peças (Apoio) Automatron e 4 armas de
  apoio que faltavam, escudos Ilusión/Automatron A/B, família
  Ilusional das Cavernas (48 itens; Espinho/Dea ficaram de fora por
  limite 429 do Divine Pride), cartas de topo e acessório (65
  entradas novas) e notas de módulos/automódulos com valores (H-*:
  dano das habilidades +15%, +3% no +9, +7% no +11). Correções:
  Turbina Automatron A = ATQ%/HP% e Soquete Automatron A =
  ATQM%/HP% (estavam trocados); P-Total é resistência a Normais,
  Chefes, Tamanhos e Raças. Cobertura: equipamentos 245 estruturados
  + 101 só nota / 956; cartas 95 + 117 / 270; encantamentos 96 + 140
  / 367 nomes únicos.
- Builds salvas intactas: mesma chave de `localStorage`; item removido
  da base continua exibindo pelo nome livre (soma 0, com aviso).

## Bônus dos slots vazios, armas e restante (30/12/2026, passos 3, 4 e 5)

Continuação da ordem aprovada, em cinco lotes conferidos item a item
(patches de trabalho em `rascunhos/patch-passo*.json`, não publicados;
só LATAM confirmado, nenhum número inventado, notas exibidas limpas):

- **Passo 3 — slots vazios**: escudos (14 faltantes), topo/meio/baixo
  (91) e acessório/armadura/capa/calçado (226) ganharam bônus
  estruturado — Diademas Temporais, Elmos de Cinzas, Espólios, famílias
  Profano/Radiante, Mora, Schmidt, Temporal, Varmundt, Grácil (trajes),
  Botas Ambivalentes e clássicos. DEF/DEFM base só entraram com fonte
  renewal confirmada.
- **Passo 4 — armas por família**: Ancestrais/Primordiais/Primordial-LT
  (96 de 102), Fides (74), Invernal/Vil (52), Éden (75), OS/OSAD (23),
  Ilusionais Espinho/Dea (2), Cinzas (5 de 25) e Iniciais (2 de 15),
  com ATQ/ATQM base, bônus por refino/marcos/nível e conjuntos com a
  bota da família. O Divine Pride retornou 429 no lote Cinzas/Iniciais:
  a fonte foi parada e o restante ficou listado sem entrada.
- **Passo 5 — cartas e encantamentos**: 164 cartas e 213 encantamentos
  preenchidos (resistências por raça/tamanho/propriedade, Pedras de
  Encantamento/Feitiço/Crítico, Fatal, Super atributo, Insígnias, Joias
  Temporais, H-Desejo como dano mágico +25% etc.).
- **Cobertura final**: equipamentos **876 estruturados + 11 só nota /
  956** (69 sem entrada); cartas **161 + 99 / 270** (10 sem entrada);
  encantamentos **173 + 138 / 367 nomes** (56 sem entrada). Antes dos
  passos 3–5: 245/95/96 estruturados.
- **Sem confirmar (listado nos patches, sem entrada)**: armas Cinzas
  (20), Iniciais (13), Bastarda/Cajado Ancestral-Primordial-LT (6) e
  avulsas antigas (12) por limite de fonte; 14 peças de corpo/acessório
  sem descrição confiável ou sem confirmação LATAM; Capuz de Esquilo,
  Orelhas de Kardui, Drainiliar de Combate (valores) e Nadadeiras
  Verdes; 11 cartas e 58 encantamentos (Essências de Morroc 17/18,
  Runas Ilusionais, Ancestral/Primordial, Macabros etc.). Numa janela
  sem 429, fechar Cinzas + Iniciais via Divine Pride item a item.
- O tooltip passou a mostrar também a `nota` de bônus de conjunto
  (`conjunto.bonus.nota`). Builds salvas intactas, mesma chave de
  `localStorage`.

## Fechamento por descrição (30/12/2026)

Por instrução do Brunno ("usa a informação que está lá no momento; se
ele tem a descrição e o bônus, pode aplicar"), os itens que restavam
sem bônus confirmado ganharam entrada a partir da **descrição do
item** (ROLA Tools LATAM por ID, bROWiki, Divine Pride, RagnaPlace,
MeuRag, guias e tabelas), com a origem marcada em `notaInterna`
(campo interno, nunca exibido — tooltip continua limpo, sem
fonte/bastidor). Patches de trabalho em
`rascunhos/patch-descricao-*.json` (não publicados).

- Entraram **121 entradas**: 59 equipamentos (43 armas — Cinzas,
  Cinzas-AD, Iniciais, Bastarda/Cajado Ancestral/Primordial/LT e
  avulsas — e 16 peças de corpo/cabeça/acessório), 10 cartas e 52
  encantamentos (Essências de Morroc, Runas Ilusionais, Pedra da
  Conjuração 3, Ancestral/Primordial e Macabros).
- Correções achadas no caminho: Pedra da Conjuração 1/2 é conjuração
  **fixa** -1% (não variável); nome do anel do conjunto das
  Essências padronizado para Anel do Capiroto.
- **Cobertura**: equipamentos **934 estruturados + 12 só nota / 956**
  (10 sem entrada); cartas **169 + 101 / 270** (0 sem entrada);
  encantamentos **215 + 148 / 367 nomes** (4 sem entrada).
- **Restou sem descrição localizada (14)**: armas Motosserra, Punho
  de Cinzas, Punho de Cinzas-AD, Sabre Iluminado, Shuriken Huuma
  Inicial, Soqueira Inicial, Tiro Rapina e Tufão (429 na leitura por
  ID — fechar numa janela espaçada); Drainiliar de Combate e Anel do
  Sentinela (sem valores nas fontes); Músculo 1/2 e Intelecto 1/2
  (só nome/chance nas tabelas, sem descrição de bônus).
- Ressalvas registradas em `notaInterna`: Espinho Violeta como
  Violet Halo, Traje de Atirador de Elite (ambiguidade 2381/2382),
  Perna Excelion parcial, Orelhas de Kardui com ID divergente.
  Builds salvas intactas, mesma chave de `localStorage`.

## Tooltip em português (30/12/2026)

A pedido do Brunno, varredura de inglês visível nos bônus/tooltips:
231 notas exibidas traduzidas (nomes de habilidades em inglês viraram
o nome pt-BR da base de skills — ex.: Fatal Menace → Ofensiva Fatal,
Severe Rainstorm → Temporal de Flechas, Psychic Wave → Onda Psíquica;
sem nome oficial conhecido, tradução descritiva), siglas P.Atk/S.Matk
→ P.ATQ/S.ATQM, Res/MRes → TEN/TENM, C.RATE → T.CRÍT, autocast →
autoconjuração, proc → efeito temporário, e duplicações entre
parênteses removidas. Automódulo H-Neutral renomeado para H-Neutro
(base + bônus), com migração/alias para builds salvas com o nome
antigo. Números e estrutura intactos (conferido contra a versão
anterior); campos internos (`fonte`/`notaInterna`) não foram
mexidos. Restam só nomes próprios/oficiais em pt-BR (Picky, Napalm,
Desperado, Adoramus, evento Booster, armas Calf).

## Tooltip igual ao balão do Divine Pride (30/12/2026)

A pedido do Brunno (print do Báculo Adulter Fides [2]), o tooltip
flutuante foi reformulado no padrão do balão do Divine Pride: fundo
branco, título com os slots de carta no nome (`[0]`/`[1]`/`[2]`/`[3]`,
quantidade real conferida item a item — campo `slots` na base; o nome
interno não muda, então build salva continua casando), ilustração
grande à esquerda e descrição à direita, separadoras tracejadas,
efeitos em azul linha a linha na ordem da descrição do cliente
(campo `efeitos`; `@` = título de marco, ex. `@Refino +7 ou mais:`)
e bloco final com Tipo, ATQ/ATQM ou DEF/DEFM, Nota, Peso, Nível da
arma/equipamento, Nível necessário e Classes. Carta segue o mesmo
padrão; encantamento usa as linhas do bônus em azul. Campo sem
confirmação não aparece — nada inventado.

Dados coletados por ID da descrição do cliente LATAM (ROLA Tools,
1.213 itens, mesma descrição do balão): equipamentos 956 com
slots 923, descrição/tipo/peso 915, efeitos 850, ilustração 943,
nível necessário 905, classes 904, ATQ/ATQM/nível da arma 471
(armas), DEF 443; cartas 270 com efeitos 262 e ilustração 269.
Restam 33 equipamentos sem slots confirmados (26 sem descrição
LATAM na fonte + 7 sem ID) — exibidos sem colchete até confirmar.

Bônus conferidos contra a descrição: `porRefino` adicionado onde
faltava (família Fides de uma mão/livro, Ancestrais/Primordiais,
Cinzas-AD, Gelerdria) e corrigido onde estava pela metade (Chapéu
de Oficial-LT, Diadema Temporal Real); família Fides (74 armas) com
marcos +7/+9/+11/+12 exatos da descrição em `refinoMinimo` (nota,
sem somar percentual restrito como genérico). Teste Báculo Adulter
Fides: ATQM 340 (refino 0) → 376 (+7) → 394 (+9/+11) → 412 (+12).

## Equipamentos contidos e centralizados (30/12/2026)

A pedido do Brunno (print do Guardião Imperial com AC-B44-OS [2]
repetida no escudo): a tela de Equipamentos virou grade de 5
fileiras de altura fixa e igual nas duas colunas (a arma de duas
mãos repetida no escudo alinha com a linha da arma), chips de
refino/carta/Encant. 2/3/4 em uma linha só — nome longo trunca com
reticências e continua inteiro no title/tooltip — e sprite central
contida na coluna do meio, sem sobrepor as linhas. Janela contida,
sem rolagem horizontal, no desktop e no celular (≤420px: centro em
cima, colunas lado a lado com a mesma altura de linha).

## Fundo azul e branco (30/12/2026)

A pedido do Brunno, o fundo da página saiu do azul/verde (céu e colinas) para azul e branco: gradiente de azul no topo, faixa branca no meio e azul mais fechado embaixo, mantendo as janelas bege estilo jogo. O rodapé ganhou fundo azul translúcido para o texto branco continuar legível sobre qualquer trecho do gradiente.

## Carta e encantamento na janela separada (30/12/2026)

Print do Brunno: ao selecionar carta no editor do slot, a lista
suspensa era cortada pela janela, igual acontecia antes com
equipamentos. Agora clicar no campo Carta (e Encant. 2/3/4, e no
nome) abre a mesma janela de seleção separada dos equipamentos —
busca dentro dela, rolagem interna sem corte, tooltip Divine Pride
no hover/ⓘ, texto livre como reserva no rodapé. O campo do editor
virou só exibição clicável (readonly); a lista suspensa antiga foi
removida. Refino continua editável direto, e o ✕ limpa sem abrir.

Cartas separadas por peça, conferidas na auditoria da base (270):
cabeça 37 (lista única usada em topo/meio/baixo — antes meio/baixo
não listavam carta nenhuma), armadura 32, arma 60, escudo 39,
capa 38, calçado 28, acessório 36 (Acessório 1 e 2 compartilham).
Selecionar carta da armadura mostra só cartas de armadura;
acessório, só de acessório — e assim em cada slot. Nenhuma carta
foi encontrada em slot errado na auditoria.

## Ajuste responsivo mobile (30/12/2026)

Print do Brunno no celular: editor do slot com os 3 encantamentos
espremidos (a grade de 3 colunas da camada "contidos" sobrescrevia o
empilhamento mobile), botões ✕/☰ sobrepostos vazando da janela,
chips truncando sem leitura e textos de ajuda/rodapé grandes.
Correção em bloco final do `css/estilo.css` (≤700px e ≤420px, desktop
intacto): encantamentos um por linha no editor, ✕ e ☰ lado a lado
dentro da janela, linhas de slot mais altas com chips em até 2 linhas
(vazio vira rótulo curto E2/E3/E4 e o preenchido ganha espaço para o
nome), cabeçalho/menu/atributos/habilidades proporcionais, modal de
seleção e tooltip cabendo na tela, sem rolagem horizontal
(`minmax(0,1fr)`, `min-width:0`, `overflow-x:clip`). Textos de ajuda
do editor/modal/rodapé encurtados.

## Correção mobile: rodapé e sprite (30/12/2026)

Print do Brunno no celular: "Exibir Equip." e "Limpar equipamentos"
atravessados sobre Acessório 1/2 e a cabeça da sprite cortada.
Causa: a camada mobile ≤700px fixava o palco em 5 fileiras de 78px
e sobrescrevia o layout ≤420px (centro em cima, colunas embaixo) —
as colunas vazavam por cima do rodapé e a caixa da sprite ficava
baixa demais. Correção no fim do `css/estilo.css`: ≤420px o palco
volta a fileiras automáticas (cresce com o conteúdo, página rola
normal no celular), rodapé em fluxo normal abaixo das linhas e
sprite central em tamanho padrão (120px, `object-fit:contain`,
caixa sem corte). Desktop sem mudança.
