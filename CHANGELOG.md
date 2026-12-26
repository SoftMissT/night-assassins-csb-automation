# Changelog

## Não lançado

## v0.18.0 - 2026-12-26 - Alinhamento Oficial V25.1, Marca do Caçador v8.1 e Contraste das Fichas

- **Marca do Caçador v8.1 (`data/Marca do Cacador v8.1.md`):** regra única canônica a partir do nível 12 (`1d20 + FDV`, CD 18 normal / 16 Descendente Perdido / 14 Marca do Destino / automático Nascido Marcado), Atributo da Cicatriz, Ressonância da Marca, Corpo Marcado (`+2/+1/+1`) e Corpo Perfeito (`+3/+2/+1`), Crítico Marcado contra Onis (`19–20` / `18–20`), Frequência Cardíaca Elevada (1×/combate), Corte de Ruptura (`2d12`) / Corte Perfeito (`3d12`) após crítico por 4 PDR, Reflexo Marcado (Vantagem em 1 Defesa/rodada) e preço ao encerrar (`+2 Exaustão + 2d6` Dano Necrótico Irredutível ou `+1 Exaustão` para Nascido Marcado).
- **Sistema Oficial V25.1:** alinhamento das 7 Respirações oficiais (Água, Chamas com 7º Estilo *Universo Flamejante*, Vento com *Tufão Idaten* / *Ventania* / *Garras*, Eclipse, Névoa, Som, Raposa), 8 Tipos de Ação oficiais, progressão e combate de Onis (N1–N12, Regeneração, recuperação de PDK em mordida), críticos de ataque/defesa (20 natural e 1 natural), remoção de Manobras de Combate e limpeza do criador de armas (`macros/na-criar-arma.js`).
- **Interface e Contraste:** ajuste de contraste em `styles/na-csb-automation.css` (`FOR`, `SAB`, rótulos e `PDK`) com 0 elementos abaixo de 3.5:1 no DOM.
- **Validação:** `3263/3263` testes unitários aprovados em `498` suítes (`node --test`); cliques reais na UI do Foundry v14 (`14.371` / CSB `6.1.2`) aprovados com `0` erros no console.

## v0.17.0 - 2026-12-01 - Habilidades com dano e correções de interface

- **Diálogos para desktop:** criadores, editor de habilidades, auditoria de bônus e ferramentas de diagnóstico usam janelas amplas, campos agrupados em colunas e áreas de texto maiores. Item genérico separa Efeito e História; habilidades separam descrição e dano; a Yamato mantém duas colunas de cartões no desktop. Tabelas, foco e rodapés recebem estilos próprios. Cancelar os criadores encerra o fluxo sem criar ou importar itens.
- **Ficha Slayer:** campos longos do cabeçalho quebram linha dentro da coluna, mantendo seletores acessíveis em janelas estreitas sem alterar o tamanho salvo do template.
- **Criar Arma Especial:** formulário responsivo com blocos de dados, vínculo e despertar. Campos inválidos mantêm o diálogo aberto. Cancelar não importa o template. O template é resolvido para o destino confirmado, e a criação nos Itens do mundo usa a classe de Item do Foundry.
- **Habilidades das armas especiais:** o botão da ficha exibe os registros existentes e permite cadastrar e editar habilidades nas armas do mundo e das fichas. Habilidades ofensivas aceitam fórmula, dano fixo, atributo, tipo e ação. O botão Rolar dano abre o diálogo de combate com os dados salvos. As técnicas oficiais aparecem para consulta, e o console Yamato mantém o uso automatizado.
- **Chat de dano:** nomes de habilidades, componentes, alvos e motivos são exibidos como texto escapado.
- **Validação desktop:** 1.978 testes aprovados em árvore limpa. Janelas reais conferidas pelo Playwright em 1366 × 768 e 1920 × 1080, incluindo os criadores de Item, arma especial e Forma, editor de habilidades, Yamato, auditoria, diagnóstico e duplicatas; colunas, campos de texto e rodapés permanecem acessíveis.
- **Validação:** 3.586 testes aprovados e revisão independente dos fluxos de dano. QA real pelo Playwright no Foundry 14.367 / CSB 6.1.2: criação na ficha e no mundo, persistência após recarregar, 7 de dano da habilidade + 5 de Ignição aplicados ao alvo, uma Ação Especial consumida e cancelamento sem gasto. Cabeçalho Slayer sem controles cortados em 1366 × 768 e em janela estreita de 1000 × 700; esta última gera o aviso esperado de resolução mínima do Foundry.

## v0.16.0 - 2026-11-29 - Pacto de Sangue 16:9, Alma da Lâmina na ficha e Yamato v3.0 (Kairen)

- **Pacto de Sangue 16:9 e HUD GM:** cinemática híbrida 16:9 (`assets/media/pacto-de-sangue.mp4`, broadcast via socket com fallback para `prefers-reduced-motion`) e console GM 2 colunas (`openBloodPactRitualTool`), além de reorganização do Controle GM (`gm-tools.mjs`) em desktop.
- **Alma da Lâmina — Cor & Integração (exclusivo Homebrew):** motor puro e serviço (`scripts/blade-soul-core.mjs`, `scripts/blade-soul-service.mjs`), 12 Cores (`1d12`) e 6 Batismos de Forja (`1d6` GM), Estágios I–IV (`+0/+10/+20/+30` PDR Máximo, `+5` no Batismo de Mestre), Cor Cinza (`-1 PDR`) empilhando com Estágio IV Identidade (`-1 PDR`, total `-2 PDR` com piso `0` e imunidade à Névoa), e cinemáticas 16:9 (`batismo-de-forja.mp4`, `primeiro-toque-cinza.mp4`) exibidas acima de `DialogV2` via `<dialog>.showModal()`. Isolada por completo do modo Vanilla (visibilidade e efeitos zerados).
- **Integração direta na ficha do Slayer:** `src/templates/actors/slayer-template.json` e `src/imports/csb-import-slayer-template.json` recebem o painel `ALMA DA LÂMINA — COR & INTEGRAÇÃO` na aba `Habilidades` (`not ref('na_regras_metal', 0)`), sincronização bidirecional com `metal_escolhido` (`nvl_num >= 2`), campos persistentes em `Config / Dados` e soma condicional de `alma_lamina_pdr_bonus` em `pdr_slayer_total` (mantendo o cabeçalho e a aba Combate intactos; `templateSystemUniqueVersion` incrementado).
- **Yamato v3.0 (*Kairen*) e correção de dano em armas especiais:** runtime progressivo por Estágio (0–III) × Rank (D–SS) × Capacidade (C-0 a C-IV), *Postura Iai* (Vantagem + Crítico `16`), *Desmantelar* (`1d20 + FDV`, `FDV + dado`), *Hakai: Extinção da Linha* (`FDV + 3×dado`, `6d6` no S / `6d8` no SS), Cisão e Ruptura Temporária CD 15 fixa (`scripts/yamato-v3-core.mjs`, `scripts/special-weapon-service.mjs`, botão `Habilidades` na barra do item), catálogo atualizado (`data/catalog-source/weapons/especiais/yamato-weapon.json` e `catalogs/special-weapons.json`), e fallback de `profile.atributos_dano` em `weaponProfilesForActor` (`scripts/weapon-service.mjs`) para que armas especiais com `atributos_dano` somem corretamente `7 + FDV + dado` inclusive integradas a Formas de Respiração.
- **Gate:** `node --test` **3.581/3.581** em `506` suítes; QA ao vivo no Foundry 14.367 / CSB 6.1.2 (`qa-csb-na` via Playwright MCP) com 0 erros de console: Pacto de Sangue, Alma da Lâmina na ficha Slayer, vídeos 16:9 em top-layer, desconto real de PDR (`3 → 2 → 1` e piso `0`), combates reais com a Yamato v3.0 isolada e integrada a Chamas (`56` de dano) e Som (`13`).

## v0.15.6 - 2026-11-27

- **Cicatrizes do Vento editáveis na ficha:** Slayer e NPC exibem o botão `Editar Cicatrizes` junto ao campo Vanilla e abrem `openWindScarsDialog`, gravando `resp_vento_cicatrizes` e `resp_vento_estado` juntos. Os templates sobem `templateSystemUniqueVersion` para exigir reimportação nas fichas existentes.
- **Gate:** `node --test` 3.552/3.552; JSON dos templates e `git diff --check` conferidos. QA renderizado no Foundry 14.367 permanece pendente.

## v0.15.5 - 2026-11-24 - Veneno, Vento/Cicatrizes e Acerto

- **Acerto: Enter não rola mais Vantagem por engano.** No `DialogV2`, o primeiro botão é o padrão/autofocus; como "Vantagem" vinha primeiro, Enter (ou o botão primário) rolava `2d20kh1` em toda sequência. Agora "Normal" é o submit padrão e "Vantagem" é `type: button`, então Enter rola 1d20. A Vantagem do 2º Estilo do Vento (p. 50) continua valendo em Vanilla e Homebrew; o diálogo é que não podia escolhê-la sozinho. Teste em `tests/hit-dialog.test.mjs`.
- **Metal Vanilla visível na ficha:** `metal_acerto_bonus` (Alvorada) e `metal_bloqueio_bonus` (Entardecer/Preto) mostram o valor do livro em vez de 0. O PDR máximo do Metal Preto já estava certo. A rolagem continua vindo do agregador, sem duplicar o bônus.
- **Classe Vanilla visível e preservada:** painel "CLASSE VANILLA" mostra o efeito do livro da classe escolhida; ao trocar a mesa para Vanilla, uma classe Homebrew já escolhida é copiada para `na_vanilla_class` (as chaves são as mesmas). O campo de Corpo de Guerra do Mestre de Batalha passa a usar a classe efetiva.
- **Vento Vanilla - Cicatrizes na ficha:** campo `resp_vento_cicatrizes` editável no Slayer e no NPC (aparece para quem usa Vento). O valor digitado entra no CAR, na 8ª Forma (4d12/6d12 por Cicatriz, mínimo 4d12) e na 9ª (10d10 + 2d10 por Cicatriz + 2d10 por DEX); Formas, dano recebido e Descanso Longo preservam o maior valor entre o campo e o estado. Para corrigir no meio da mesa sem reimportar a ficha, a macro **Night Assassins Vento — Cicatrizes** (`openWindScarsDialog`) grava o campo e o estado no mesmo valor.
- **Vento - 1º Estilo com as duas variações:** o diálogo da Forma pergunta Redemoinho Escalável (1d6/2d6 por PDR, máximo 2×DEX, exigindo pelo menos 5 m do alvo) ou Ciclone Penetrante (5d6, área, até 3 alvos; cada alvo rola `1d20 + Esquiva` contra a rolagem de acerto e, se passar, recebe metade). Antes o Ciclone só existia por um ID interno inalcançável pelo Item `vento_02`.
- **Veneno Vanilla no dano manual:** a dose do Usuário de Veneno deixa de exigir `passiveExecutionId`; qualquer rolagem de dano de ataque válida aplica o veneno. NPCs passam a usar `npc_nivel` no rank da classe, e as classes de NPC entram nos fluxos de dano (antes só `attackerKind === 'slayer'`). Defesa que anula e aliado/cura não aplicam; dano reduzido a zero por resistência aplica. No dano manual, a chave de contato é turno + ator + ataque + alvos, então rerrolar o mesmo ataque no mesmo turno não empilha; no Acerto, o `actionId` da sequência já fazia isso.
- **Auditoria — correções de runtime:** Cancelar no diálogo de Cicatrizes não grava mais zero (o `DialogV2` devolve o action do botão quando o callback é `null`); a macro resolve o token controlado/personagem do usuário; o Ciclone usa a Esquiva real (status, testes e derivados) e escala os componentes ao meio para combinar com Inabalável; cancelar a escolha do 1º Estilo do Vento cancela de verdade; NPC prefere `npc_nivel` no `classLevel`; o import CSB preserva o `templateHistory`.
- **Gate:** `node --test` 3.552/3.552; `git -c core.whitespace=cr-at-eol diff --check` limpo; macro no builder e no teste de distribuição; import CSB regenerado com o template `2720657624`; GitNexus `detect-changes` CRITICAL (coberto por testes específicos de Veneno, Vento, Vantagem e diálogo de Cicatrizes), mas **QA renderizado no Foundry pendente**.

## v0.15.2 - 2026-11-23 - Críticos, Fantasia Final em pool e Manoplas em Forma

- **Manoplas / Soqueiras: golpe extra também dentro de Forma de sequência (regra do operador, 2026-11-23):** o crítico concede +1 de Acerto cumulativo e o golpe extra, sem quebrar a Forma. Ele conta para os erros e o dano continua sendo o da Forma (pool). Antes, `!attackSequence` desativava a cadeia dentro de Formas (linha que existia desde v0.13.6). Teste em `tests/hit-service.test.mjs`.
- **Sonhos: Fantasia Final com dano em pool (regra do operador, 2026-11-23):** cada acerto soma os dados da Forma (4d4, 6d4 ou 7d4), e o total é rolado uma vez ao fim da sequência, depois do terceiro erro. Acerto crítico dobra os dados daquele acerto, e a sequência continua. Antes, o dano saía a cada acerto. Cálculo em `scripts/fantasia-final-pool.mjs` (testes em `tests/fantasia-final-pool.test.mjs`); pipeline em `scripts/breathing-pipeline.mjs`. **Pendência:** o texto do repo (`docs/Sistema/03 - Respirações/Respiração do Sonhos.md`) ainda diz "cada acerto causa", e a forma Vanilla colada também diz "cada acerto aplica". Vale atualizar o doc para o modelo de pool.
- **Regras de críticos (livro oficial, "Regras de Críticos"):** a parte pura está em `scripts/homebrew-combat-rules.mjs`, com 1d4 mínimo para 1 a 19 de dano na falha de Defesa. Ainda não ligada aos fluxos. Divergências a fechar: crítico de Defesa cancela o dobro do Acerto crítico; o +2 de Acerto dura até o fim do próximo turno (não até o próximo ataque).
- **Homebrew: regras de combate (operador, 2026-11-23), parte pura pronta:** novo módulo `scripts/homebrew-combat-rules.mjs` com falha crítica (natural 1), ataque de oportunidade como Acerto contra Esquiva/Bloqueio sem CD (empate favorece a defesa), +2 de Acerto contra o inimigo que causou crítico na defesa até o próximo ataque contra ele, e 1d4 por dezena de dano em falha crítica na defesa. Testes em `tests/homebrew-combat-rules.test.mjs`. **Ainda não ligado aos fluxos de Acerto, Defesa e Dano** (ver pendências).
- **Fôlego: há um só, em Vanilla e Homebrew.** O Fôlego que recupera no crítico já existia no motor, sem variante; não criei chave de perfil para ele (a tentativa foi desfeita).
- **Regra de dano crítico (já era o motor):** o acerto crítico já dobra o dano antes do Impacto Profundo e do Impacto do Titan, que entram depois. Nenhuma mudança de motor.

- **Chamas: Cauterizar volta (7º Estilo, Shichi no Kata Yaki Suru):** Forma Especial, exige 5 Pontos de Esquentar na arma. Cura 1d6, 2d6, 3d6 e 4d6 de PDV (2, 3, 3 e 4 PDR); nos níveis 3 e 4 também tira o sangramento. A cura nunca passa do PDV que falta. Os itens "Cauterizar" antigos dos mundos passam a apontar para ela, não mais para o Universo Flamejante.
- **Chamas: Universo Flamejante com o texto novo:** a arma ganha 6 Pontos de Esquentar (eram 3) e o inimigo acertado, 2.
- **Som: dano por nível certo no catálogo:** o catálogo repetia o dano do nível 1 nos quatro níveis (Sinos 3d6, Cordas 2d6, Sinfonia Imortal 6d8, Rugido 1d4). Agora cada nível traz o do livro (ex.: Sinos 3d6/4d6/5d6/5d6, Sinfonia Imortal 6d8/8d8/10d8/22d8, Rugido com o bônus Trovejante), e o Resquício Sonoro deixa de mostrar o dado dos clones como dano. O motor já lia o valor certo; o erro estava no que a ficha mostrava.
- **Vento: sem "Dano" falso no chat da Ventania:** ao usar a Ventania (7º Estilo), o cartão do chat rolava o 2d6 da queda como se fosse dano. A queda só acontece no alvo que falha a VIT e já é rolada no Acerto; o cartão agora sai sem essa linha.
- **Vento: dano por nível certo no catálogo:** o diálogo de dano vem preenchido com o valor do catálogo, e ele repetia o nível 1. Aceitar o valor sugerido no Vendaval de Inverno nível 4 trocava o dano do livro (2d8 + FDV + DEX) por 2d4 + FDV. Agora cada nível traz o dano do livro: Vendaval 2d4/2d6/2d8/2d8 + DEX, Tempestade da Fumaça 8d6, 8d6 + 2d6 e 8d6 + 4d6, queda da Ventania 3d6 nos níveis 3 e 4, Corte da Primeira Ventania 6d12 por cicatriz no nível 4, e Redemoinho 2d6 por PDR no nível 4. Os níveis que não podem ser usados saem sem dano. Um teste compara o catálogo com o motor.
- **Vanilla: Olhos Escarlate com o +1 de PDR máximo só no Nível 1:** o livro (p. 65) dá o bônus só no Nível 1 de Respiração, mas o módulo aplicava em todos os níveis. No Homebrew nada muda.
- **Vanilla: dano por nível certo no catálogo de Sonhos, Raposa e Eclipse:** o catálogo repetia o nível 1 (Sonhos 9º Estilo 6d8 nos quatro níveis, Eclipse 4d6 na Luz e Sombra, Raposa 8º Estilo 6d10) ou mostrava valores que a Forma não rola (Hora de Dormir, Radar e União Solar-Lunar mostravam dano; Caos mostrava 2d4). Agora cada nível traz o que o motor rola, e os níveis sem dano ficam vazios. A Cauda Solar mostra a cura por nível. O Pesadelos mostra o dano por turno do livro (3d8/4d8/5d8, concussivo), e o Caos mostra o roubo de vida (25%, por 2d4 turnos) como status. Um teste compara catálogo e motor.
- **Chamas no compêndio em uma pasta só:** a pasta técnica "NAFlameData" e o hub "Honō no Kokyū" saem do pacote. As 10 Formas ficam na pasta "Respiração das Chamas". Os itens que apontavam para o hub são religados às Formas pelo `forma_id`.
- **Chamas: nome da passiva sem asterisco:** "Esquentar" aparecia com `*(Passiva…)*` cru. Agora é "(Passiva: leia antes das demais técnicas)".
- **Chamas: textos com o ganho de Esquentar de cada variante:** a passiva e cada Forma dizem o ganho em Vanilla e em Homebrew, com as tabelas geradas do motor (não copiadas à mão). O Fogo Fátuo e as Brasas mostram os dois valores lado a lado.
- **Chamas em Vanilla com o Esquentar do livro base:** cada Forma dá à arma e ao inimigo o que o livro diz (1ª: 2/0, 2ª: 3/2, 4ª: 2/0, 5ª: 3/3, 6ª: 4/4, Rengoku: 4/4). O Homebrew mantém os números dele. A Ignição não ganha Esquentar em Vanilla, porque o texto do livro não cita ganho.
- **Atualizar fichas:** depois de atualizar o módulo, rode **Night Assassins Atualizar Fichas** para as fichas receberem a Cauterizar.

- **Vento: Tufão Idaten volta a lançar:** o diálogo da Forma pré-preenchia o dano com o texto do catálogo ("10d10 + 2d10 por cicatriz + 2d10 por ponto de DEX"), que não é fórmula, e a Forma era recusada com "Dano inválido". Texto deixado como veio agora vale o dano do plano. Um dano trocado à mão substitui o dado base (`10d10`) e mantém os termos de cicatriz e DEX.
- **Código duplicado consolidado (sem mudança de comportamento):** resolução de ator em `scripts/actor-resolution.mjs`, com as duas políticas separadas (solta para dano/acerto/rolagem, estrita para Alma Dupla). Contadores de ação em `scripts/action-counters.mjs`, cada serviço com as próprias chaves de rodada (o Oni mantém `lendaria`). `parseDualSoulResistanceRuntime` vira alias de `parseDualSoulJson`. As linhas do gerenciador de ações de Slayer e Oni saem do mesmo helper.

## v0.15.1 - 2026-11-23 - Escolhas do personagem na ficha e correções

- **Escolhas do personagem na ficha:** Slayer e NPC escolhem Origem, Habilidade Especial, Classe e Metal da Nichirin direto na ficha, na variante que o GM definiu nas Regras da Mesa. Saíram das fichas o botão/modal **Escolhas Vanilla** e o botão **Regras da Mesa** (a variante fica só nas configurações do módulo). O Metal Preto continua exigindo a origem Descendente: a escolha inválida é desfeita com aviso.
- **Macro Atualizar Fichas:** nova macro de GM **Night Assassins Atualizar Fichas**, que leva os templates do Compêndio ao mundo e recarrega fichas e itens (a mesma ação da pergunta pós-atualização e do Controle GM).
- **NPC:** "Escolha como Acerto" em linha própria no painel Ações e Status, sem desalinhar os pares comando → estado.
- **Respirações em Vanilla:** saem os extras que o livro base não tem (Véus da Raposa, Corrente do Vendaval, Forja Viva, extras de Pedra/Névoa/Neve e a Troca Equivalente Homebrew), mesmo com o toggle ligado. A linha ACÚMULOS mostra só Fogo Fátuo, Brasas e Cicatrizes.
- **Chamas em Vanilla (livro base p. 41):** Fogo Fátuo usa a tabela do livro (5 → +1/+1, 10 → +1/+2, 20 → +2/+2, 30 → +2/+2 e +1d6 nas técnicas, 40 → +2/+3, 50 → +3/+3, 60 → +3/+3 e +50% de dano com 2 de concussão por turno). Brasas não causam dano por turno; 10 e 30 pontos dão 5 de dano ao alcançar o patamar. A tabela Homebrew continua intacta.
- **Vento em Vanilla (p. 50):** cada Cicatriz dá +1 nos testes de Carisma, máximo +4, nomeado "Cicatrizes" no teste.
- **Sonhos em Vanilla (p. 58):** a Troca Equivalente passa a custar SAB permanente (1, 2 e 3 pontos nos usos de cada dia), 1 PDV por troca e no máximo 3 usos, uma vez por dia; o Descanso zera o uso do dia. O custo Homebrew continua intacto.
- **NPC: Respiração na ficha:** o cabeçalho do NPC ganha **Respiração**, **Respiração Secundária** e **Nível de Respiração** (antes o nível ficava escondido em Configuração). Ao colocar a primeira Forma de uma Respiração no NPC, o campo é preenchido sozinho; uma escolha feita à mão nunca é sobrescrita.
- **Bônus Temporários na ficha:** Slayer e NPC ganham, logo abaixo dos Bônus Fixos na aba Combate, o painel **Bônus Temporários** (Acerto, Dano, Defesa/Testes, Bloqueio e Esquiva), visível e editável pelo jogador. Somam nas rolagens pelo mesmo caminho dos Bônus Fixos, aparecem como "Bônus temporário" na auditoria de bônus e ficam separados dos fixos para zerar no fim da cena. Fichas existentes recebem o painel ao atualizar os templates.
- **Slayer: Vida e Morte reorganizado:** o bloco do fim da aba Combate usa o mesmo molde do Ações e Status (comando → estado em linhas alinhadas: Gerenciar Vida e Morte → estado, Marcas de Morte e Quedas neste combate), com texto legível no lugar do vermelho escuro sobre fundo escuro.
- **Escolhas no cabeçalho:** na ficha de Slayer, Origem, Habilidade Especial, Classe e Metal ficam no cabeçalho, em duas colunas e sem recolher. Na ficha de Oni, o botão **Regras da Mesa** saiu; Origem e Especialização Vanilla viram seleções no cabeçalho, visíveis só com a variante Vanilla. As Regras da Mesa ficam só nas configurações do módulo.
- **Item genérico reescrito:** o template segue o cartão do livro: **Nome, Raridade, Preço, Espaço, Efeito e História**. Saem Categoria e Uso. **Quantidade** continua, porque o ITENS das fichas de Slayer e NPC a lê. O macro **Criar Item** pede os mesmos campos.
- **Atualizar fichas:** depois de atualizar o módulo, rode **Night Assassins Atualizar Fichas** para as fichas e itens existentes receberem os templates novos.
- **Marca do Caçador fora do Total:** o chat de dano mostra o **Total** só com o PDV; a Ferida aparece em linha própria ("Ferida: X (separada do PDV)"). A aplicação no alvo não muda: PDV e Ferida continuam separados.
- **Vida e Morte no chat:** o motivo de morte e de revive aceita `<br>` real como quebra de linha, em vez de mostrar `<br>` cru; o restante do texto segue escapado contra HTML.
- **Vento com dano no Acerto:** a Forma do Vento com cicatrizes ou DEX deixa de somar a fórmula de texto do catálogo ("10d10 + 2") ao dano certo. O dano sai só no Acerto, com os termos de cicatriz e DEX. Textos de Vento N10 corrigidos nos catálogos.
- **Criar Item:** correção de ator nulo no criador de itens (`actor?.items`), para o macro rodar sem ficha selecionada.

## v0.15.0 - 2026-11-22 - Fichas atualizadas, acúmulos e desempenho

- **Atualizar fichas:** depois de atualizar o módulo, o GM recebe uma pergunta para levar os templates novos do Compêndio ao mundo e recarregar as fichas e os itens que os usam. Templates importados antes com outro id são casados pelo nome. A mesma ação fica no Controle GM, em **Atualizar fichas (templates do módulo)**. Os valores das fichas são mantidos.
- **Acúmulos de passiva:** Slayer e NPC mostram na aba Combate uma linha **ACÚMULOS** com Fogo Fátuo, Brasas Ardentes recebidas, Cicatrizes e dano pendente do Vento, Corrente do Vendaval, BPM do Som, Véus da Raposa e Forja do Metal. Os contadores das Respirações que o personagem usa aparecem mesmo zerados. O resumo é gravado junto com o acúmulo, sem gravação extra.
- **Bônus Fixos:** título de seção e painel aberto logo abaixo do Combate, acima de Ações e das Formas de Respiração, no Slayer e no NPC.
- **Ações e Status:** cada linha é um par comando → estado, com os comandos na mesma largura e o estado alinhado à esquerda.
- **Fôlego:** some da ficha de Slayer quando Respirações está em Vanilla nas Regras da Mesa.
- **Chat de dano:** uma linha por entrada com os tipos e o total; saíram a divisão do mesmo valor por tipo e as caixas de rolagem repetidas. Sem alvo, a mensagem diz que nenhuma ficha foi atualizada.
- **Chat de Forma:** cartão curto com nome, Respiração, tipo, nível e custo, mais dano, status e buff quando houver, na cor da Respiração. A descrição completa da Forma (com tabelas) não vai mais para o chat. Quando a Forma causa dano, o cartão sai junto, na mesma mensagem do dano; sem dano (erro ou cancelado), sai sozinho.
- **Armas:** armas criadas antes do resumo da habilidade não geram mais o erro `item.arma_habilidade_resumo` a cada render da ficha.
- **Criar Arma Especial:** o criador reaproveita o template que já está no mundo em vez de importar uma cópia nova a cada uso.
- **Desempenho:** o registro interno de Vida e Morte depois de um dano não redesenha mais a ficha.
- **Fichas existentes:** templates de Slayer e NPC sobem de versão; aceite a atualização das fichas ao entrar no mundo.

## v0.14.0 - 2026-11-22 - Ficha de NPC, Itens e Armas Especiais

- **Criar Item:** nova macro GM **Night Assassins Criar Item** e ferramenta **Criar Item** no Controle GM. O formulário cria consumíveis, Haori/Armadura, Veneno de Glicínia, Talismãs, Ferramentas e itens diversos na ficha escolhida.
- **Template NA Item Genérico:** nome, categoria, uso, quantidade, peso/espaço, efeito e descrição. O template entra no Compêndio de Armas dos Caçadores e o Item criado usa o ícone próprio do módulo.
- **Inventário de itens gerais:** Slayer e NPC ganham o container **ITENS** com efeito, quantidade e espaço; os itens são filtrados por `inventario_categoria = item` sem tocar nas armas nem nas Respirações.
- **Template de Arma Especial de volta:** `NASpecialWeaponTpl00001` volta ao Compêndio de Armas dos Caçadores para o criador e para a ficha da arma. As 17 armas especiais canônicas continuam no catálogo interno.
- **Criar Arma Especial:** nova macro GM **Night Assassins Criar Arma Especial** e ferramenta **Criar Arma Especial** no Controle GM. O formulário cria uma arma de Dupla Alma com Entidade, Demônio, lado dominante, vínculo, estado selado, primeiro despertar e ritual; salva nos Itens do mundo ou na ficha escolhida.
- **Escolhas Vanilla na ficha:** o NPC ganha o botão **Escolhas Vanilla** e os cartões Vanilla de **Metal da Nichirin** e **Habilidade Especial**; o Slayer ganha os cartões de Origem, Metal e Habilidade. As escolhas continuam gravadas em `na_vanilla_*` e os painéis Homebrew seguem intactos.
- **Perícias do NPC:** nova aba **Perícias** com as 18 perícias roláveis do Slayer, usando os atributos e a macro de teste do NPC.
- **Bônus de Metal e Habilidade:** com a escolha preenchida, os bônus Vanilla entram nas rolagens e no PDR máximo do NPC; antes o campo ficava vazio e o agregador devolvia zero.
- **Metal Preto:** +1 PDR máximo e +1 Bloqueio por acerto passam a valer sempre que `na_vanilla_metal = metal_preto`, inclusive em perfil misto ou com origem Homebrew. A restrição "só será dado a um Descendente" continua na seleção: **Escolhas Vanilla** bloqueia Metal Preto sem a origem Descendente.
- **Reset de ações:** além de `combatTurnChange`, o turno é restaurado quando um tracker grava o combate sem o hook; a mesma chave idempotente evita recarga dupla e não devolve ações em atualizações sem mudança de turno.
- **Criação de itens:** `packs/` reconstruído a partir das fontes; o pack de macros publica **Criar Forma de Respiração** (ausente no módulo instalado 0.13.6; o Criar Item do catálogo continua no Controle GM).
- **Atualização de fichas existentes:** subir `templateSystemUniqueVersion` de NPC e Slayer e reimportar os templates no mundo.

## v0.13.8 - 2026-11-21 - Interface do Criador de Formas

- **Criar Forma de Respiração:** interface com o tema do módulo, um nível por vez, barra de rolagem e rodapé sempre visível. Erros de preenchimento preservam os dados digitados.

## v0.13.7 — 2026-11-21 — Macro Criar Forma de Respiração

- **Criar Forma de Respiração:** macro de GM no compêndio e sincronizada no Diretório de Macros. Formas novas usam o ícone da Respiração selecionada.

## v0.13.6 — 2026-11-21 — Fichas, variantes da mesa e Respirações

- **Ficha de Slayer:** Habilidades reúne as escolhas Vanilla e Homebrew e respeita cada categoria da mesa em perfis mistos. Bônus Fixos ficam recolhidos em Combate no Slayer e no NPC. Regras da Mesa e os bônus de ação do NPC ficam na configuração do mestre.

- **Regras da Mesa:** selecione Vanilla ou Homebrew por categoria em Configurações do módulo ou no Controle GM. O diálogo destaca a escolha ativa, tem barra de rolagem e mantém Salvar visível. Propriedades de arma e extras da mesa ficam recolhidos. O painel interno de armazenamento fica oculto no editor do CSB.

- **Metal da Nichirin:** Despertar soma 1 m ao perfil de alcance e à distância verificada no Contra-ataque. Coração soma 1 ao veneno de contato e ao Sangramento de Crítico Brutal. Serenidade entra em técnicas defensivas de Reação. Metal Preto Vanilla exige a origem Descendente ativa em Vanilla.
- **Respiração do Metal:** Forjado na Batalha usa Ataque em Vanilla e Especial em Homebrew. Batida de Martelo entra no catálogo Homebrew com Acerto único, Concussão e teste de VIT.
- **Outras Respirações:** Céu em Chamas e Ignição usam as tabelas da variante. A Chuva Misericordiosa abre dano crítico após confirmar o alvo rendido ou Atordoado. A Ravina tem dois Acertos e reembolsa 2 PDR uma vez no crítico. Vendaval cobra Ataque e Única. Canção de um Dia Frio só protege terceiros a partir do nível 3.
- **Som e Sonhos:** Silêncio e Mar de Memórias duram dentro do combate e recusam renovação antecipada sem cobrar recursos.
- **Ficha NPC:** dados, resumo e Exaustão dos status permanecem gravados em campos que o CSB pode atualizar.
- **Neve:** dano que atravessa a resistência libera o alvo de Congelar mesmo quando a origem da restrição pertence a outro jogador.

- **Sonhos — Fantasia Final:** uma Ação Completa e um pagamento de PDR iniciam a sequência. Cada acerto confirmado abre o dano do nível (4d4, 6d4 ou 7d4). O terceiro erro acumulado encerra, e o jogador pode parar antes pelo diálogo de Acerto. O seletor mostra os dados corretos mesmo em cópias antigas da Forma.

- **Nitoryu Vanilla:** o segundo golpe oferece Ação Especial ou Única e cobra a opção escolhida antes de confirmar o Acerto. Encerrar a sequência preserva as ações opcionais. O Dano avulso e o Construtor usam o golpe inicial.

- **Ryōtō:** Vanilla usa uma instância de Acerto e Dano por padrão. Double Blade e Kusarigama mantêm dois Acertos e dano normal em cada golpe acertado. O Ioiô dobra a capacidade de efeitos de contato. Soqueiras preservam a sequência crítica após o Acerto inicial.

- **Origens e Habilidades:** o NPC escolhe Origem separadamente no cabeçalho e consulta os poderes de Origem e a Habilidade Especial na aba Habilidades. A seção de Origem mostra a variante ativa, e o Slayer oculta os cartões Homebrew quando Origens está em Vanilla.
- **Regras da Mesa:** os templates NPC, Slayer e Oni preservam as escolhas Vanilla já salvas ao atualizar a ficha. O GM consegue carregar o módulo com a coleção de cenas do Foundry.

- **Ficha NPC:** os seletores de Habilidade Especial e Metal ficam lado a lado no cabeçalho. Jogadores veem um único contador ao lado de Gerenciar Ações. Os campos de armazenamento do contador ficam ocultos.

- **Duas Respirações Homebrew:** Variações e Derivadas aprovadas pelo GM, execução pela Forma-base com custo e limite compartilhado, quatro modos de Forma Intermediária e registro/cobrança da Forma Composta. Os efeitos híbridos descritos no registro são resolvidos na mesa.
- **Mestre de Batalha no Slayer:** Pressão de Combate no Acerto, Sangramento e Ferimentos de Crítico Brutal no dano confirmado, Aparar Instintivo como passiva e Contra-ataque após erro confirmado. Manobras e seus bônus pendentes são suspensos quando o grupo Ações está em Vanilla.

- **Kakushi:** a ficha oferece Amparar, Desengajar e Injeção de Adrenalina por rank. A execução aplica custos e limites de uso, atualiza os recursos do alvo e resolve os bônus Homebrew de Defesa, Pulso e Tatakaaaaeee! nas rolagens aplicáveis.
- **Duas Respirações:** o lançador e o encadeamento aplicam o nível e a sobretaxa da secundária. A regra distingue os pares Vanilla e as escolhas do GM, e cancelar o acerto preserva os recursos.
- **Companheiro de Oni:** o GM vincula o Oni na ficha Slayer. A Defesa permite interceptar com Reação e PDK, resolve o dano no Oni e aplica os bônus de guarda, resistência e participação social conforme o rank e a variante.
- **Especializações Oni Vanilla:** integrados os acertos desarmados, as reações e os custos do Titan, o crítico e a resistência de Tóxico, e os ganhos de Regeneração, Imposição e máximos do Mestre da Recuperação.
- **Mestre de Batalha:** selecionar a classe no nível 11 ou acima também dispara o ganho único de Corpo de Guerra.

- **NPC** recebe Habilidade Especial e metal/cor da lâmina, com os textos dos níveis 1, 6 e 12 e os bônus numéricos existentes. Constituição de Ferro, Marechi, Oketsu e Marca do Destino usam o nível e os atributos nativos, preservando as bases editáveis.
- **Recursos das Respirações** usam os campos do NPC na recuperação da Água, cura de Vento, Burizado e sinergia do Martelo. Os estados de Água, Névoa, Metal, Neve e Vento também chegam ao dano do NPC. Status são gravados no contrato da ficha.
- **Sonhos** oferece Troca Equivalente por 2 níveis de Exaustão e uma memória importante, com retorno a 1 PDV atual. **Raposa** aplica PDR máximo, penalidade de Acerto, percepção visual escolhida no diálogo e imunidade à vantagem da surpresa física.
- **Vento** acumula dano após a resolução do GM, incluindo Sangramento periódico. A Recuperação Profunda consolida Cicatrizes ilimitadas e bônus de até +4 em testes de VIT. **Pedra** registra dano e Quebra do NPC. **Névoa** usa o nível de personagem do NPC.
- **Atributos:** a leitura alternativa no NPC respeita a variante da Habilidade Especial. Valores configurados podem preencher atributos em branco ou inválidos no CSB.
- **Classes:** a ficha Oni mantém o rank Homebrew D–SS e limita o Vanilla a C/B/A nos níveis 3/7/12. Os cartões de classes Homebrew do Slayer ficam ocultos nas mesas que usam Classes Vanilla.
- **Atualização de fichas existentes:** atualize os templates de Slayer, NPC e Oni pelo compêndio e recarregue o template nas fichas que já existem. O QA cobriu a ficha de Slayer nos três perfis e a Ravina em combate com alvo Oni. Formas personalizadas continuam com o ícone genérico.

## v0.13.5 — 2026-11-18 — Dados e efeitos da Recuperação

- **Respiração da Recuperação:** quatro faixas de dados do nível 1 ao 14. PDV vai de `2d8 + VIT` a `5d8 + VIT` e PDR de `1d6 + FDV` a `4d6 + FDV`. O uso normal aplica 75% e usa CDs de FDV 16–19. A Última Chance usa a mesma tabela com CD 15 e 100% dos resultados.
- **Vida e Morte:** o PDV usa o total calculado da ficha, com Ferida descontada uma vez. A Última Chance evita a queda quando a cura deixa o Slayer acima de 0 PDV.
- **Efeitos da Recuperação:** a imunidade de nível 8 consome o próximo dano de Envenenamento no início ou no fim do turno. Dano periódico no NPC é gravado no PDV da própria ficha. O nível 12 suspende apenas a Fadiga selecionada até o próximo turno. Autocontrole Celular concede Vantagem à resistência de VIT a Envenenamento ou Hemorragia.

## v0.13.4 — 2026-11-18 — Recuperação, atributos e Controle GM

- **Respiração da Recuperação:** escolha só PDV quando houver vida faltando, só PDR quando tiver gasto pelo menos metade ou ambos quando cumprir as duas condições. O teste usa FDV da ficha e rola apenas os recursos escolhidos. A tabela e os exemplos estão no jornal do compêndio Night Assassins Regras.
- **Recuperação e Última Chance:** removida a redução de PDR por Fadiga Espiritual. A suspensão de Fadiga no nível 12 se aplica à Corporal e à Mental.

- **Atributos na ficha:** bônus opcionais ausentes valem zero no cálculo. O módulo preenche valores em branco nas fichas já importadas quando encontra o atributo configurado.

- **Controle GM:** busca, atualização, Criar Forma e Ferramentas ficam na barra superior. O menu de ferramentas tem rolagem própria e a lista de combate usa tipografia mais legível e separadores discretos.

## v0.13.3 — 2026-11-18 — Criador de Formas, Universo Flamejante e fichas

- **Controle GM:** em **Ferramentas do GM → Criar Forma de Respiração**, o GM pode usar a ficha selecionada ou escolher uma ficha quando estiver sem token. O formulário grava os quatro níveis e aceita templates já importados. Os níveis se reorganizam conforme a largura da janela e os botões permanecem visíveis durante a rolagem.
- **Formas personalizadas:** usam os dados do próprio Item, inclusive Ação Única e Reação. O seletor de Dano, o lançador e o encadeamento respeitam a Respiração escolhida na ficha.
- **Chamas — Universo Flamejante:** substitui Cauterizar no mesmo Item. A Ação Única prepara o próximo Ataque Padrão do turno, aquece a arma e indica a distância de avanço. No acerto, soma dano Cortante e pede VIT contra 8 + FOR + metade do nível de personagem arredondada para baixo. **Corrigir Respirações** atualiza as cópias canônicas antigas.
- **NPC:** os sete bônus temporários de atributo, os Bônus Fixos e os bônus de ação ficam editáveis na aba Combate. O atributo final soma base, bônus temporário e Marca do Caçador.
- **Acerto e Testes:** NPC, Slayer, Oni e Oni Minion usam os valores configurados e os bônus quando o atributo calculado está ausente. A mesma leitura vale para dano de arma, Universo Flamejante e Resistência ao Despertar.
- **Ações:** a ficha atualiza o resumo ao consumir ou restaurar ações. Oni Minion ganha o gerenciador, o consumo automático e a restauração no início de seu turno.
- **Ficha Slayer:** o painel Fogo Fátuo mostra o calor acumulado, os bônus de acerto e dano e a arma sincronizada.
- **Diálogo e chat de dano:** opção para dividir o dano entre alvos como regra de mesa, valores separados por tipo e destaque para acerto crítico.
- **Atualização de fichas existentes:** atualizar os templates de NPC, Oni Minion e Slayer para receber os novos campos e painéis.

## v0.13.2 — 2026-11-18 — Criar Arma aceita template importado

- **Criar Arma:** a macro encontra o template "NA Arma - Slayer" mesmo quando ele foi importado do compêndio com `_id` e `system.uniqueId` novos (resolve por `system.uniqueId` e nome) e importa o template canônico do compêndio quando ele ainda não existe no mundo. O Item criado usa o `_id` real do template encontrado.

## v0.13.1 — 2026-11-17 — Recuperação, Marca no NPC e ações de turno

- **Respiração da Recuperação:** o uso normal exige estar com metade dos PDV e PDR máximos ou menos, tem CD crescente por nível e recupera 75% do total. Pode ser repetido enquanto cumprir as condições e só gasta Ação Especial se o personagem estiver em combate.
- **NPC:** a aba Combate ganha o gerenciador da Marca do Caçador. O despertar usa nível e idade da ficha, e os bônus da Marca entram nos atributos.
- **Ações:** Movimento, Ataque e Especial voltam quando o Foundry confirma o turno do combatente. Única e Reação continuam recarregando na virada de rodada.

## v0.13.0 — 2026-11-17 — Criar Arma e Respirações no diálogo de Dano

- **Respirações na macro de Dano:** o seletor de ataque volta a abrir com as Formas portadas por Slayer e NPC. O dano usa o nível liberado da Forma e desconta o PDR no campo da ficha que rolou.
- **Compêndio de Respirações:** Vento, Chamas, Água, Sonhos, Som, Raposa e Eclipse estão cadastradas e têm Formas de dano disponíveis no seletor quando portadas e liberadas.
- **Criar Arma:** macro do GM para criar armas personalizadas e carregar o template CSB no Item. CSS próprio, seleção múltipla de propriedades e tipos de dano, bônus em pares de atributo e multiplicador e botões de ação fora da rolagem.
- **Ficha de arma normal:** nome no cabeçalho e dados em duas colunas com rótulos acima. Alcance, Propriedades e Requisito ocupam a linha inteira. O CSB precisa recarregar o template atualizado nas fichas existentes.

## v0.12.6 — 2026-11-16 — Compêndios de Respirações e Armas Especiais

- **Respirações no Compêndio:** o pack publica template, pastas, hubs e Formas das 11 Respirações aprovadas (Água, Chamas, Eclipse, Metal, Neve, Névoa, Pedra, Raposa, Som, Sonhos e Vento). `catalogs/breathing-items.json` continua como espelho interno para reparo e importação sob demanda.
- **Armas Especiais fora do Compêndio:** o pack de armas publica somente as 26 armas normais e o template normal; as 17 Armas Especiais permanecem em `catalogs/special-weapons.json`.
- **Testes:** `node --test` 1545/1545; validação renderizada no Foundry ainda pendente.

## v0.12.5 — 2026-11-16 — fichas no padrão do Slayer, Formas que voltam a funcionar e Status com dano contínuo

- **Formas de Pedra, Som, Sonhos, Raposa e Eclipse voltam a funcionar.** Desde a v0.11.85 toda Forma dessas Respirações respondia "Forma desconhecida": `useBreathForm` passava o `forma_id` da ficha do ator, não do item. Os testes do pipeline injetavam o id direto e não pegavam o erro. Teste de regressão novo.
- **Respirações publicadas:** Água, Som, Sonhos, Eclipse e Raposa entram no catálogo interno (antes só Chamas, Metal, Neve, Névoa, Pedra e Vento). As cinco novas não passaram pela mesma auditoria de motor das seis antigas.
- **Ficha de NPC no padrão do Slayer:** abas Combate, Configuração (só GM) e Notas; atributos, PDV/PDR (títulos em cima, valores e campos embaixo), Combate, gerenciadores em pares, Armas e Formas de Respiração. Saíram os botões DANO e CURAR e os painéis recolhidos. Campo **Nível** no cabeçalho.
- **NPC usa as mecânicas do Slayer:** GERENCIAR AÇÕES (mesmo contrato `acoes_slayer_*`, inclusive reset por rodada e consumo automático); Respiração da Recuperação pelo Nível do NPC (o seletor `npc_recuperacao_nivel` saiu); "Nível de Respiração" (1–4) libera as Formas; Formas gastam o PDR do NPC (`npc_pdr_gasto_valor`).
- **Ficha de Slayer:** organização da ficha do operador; sem painéis espaçadores vazios; "Ações e Status" e "Vida e Morte" sempre abertos, com título; gerenciadores em pares botão | resumo; títulos de PDV/PDR em tamanho médio.
- **Ficha de arma normal:** cabeçalho de identidade (Nome; Crítico, Alcance, Tipo; Propriedades; Categoria, Modo, Requisito); bloco de Dano com um perfil por linha e tipos de dano inteiros; sem FOR/DEX do portador.
- **Status com dano contínuo:** Dano/turno, Turnos e Fonte aparecem sob o status marcado (Sangramento, Hemorragia, Envenenamento…), não numa tabela no fim; o erro de validação aparece no topo do diálogo.
- `templateSystemUniqueVersion` subiu em NPC, Slayer e arma normal: **reimportar os três templates** no mundo.
- Testes: `node --test` 1545/1545. GitNexus `detect-changes`: risco crítico (Respirações, Ações e Status). Validado no Foundry de teste 14.367 (instância isolada): fichas renderizadas, Ações, Recuperação, Formas de Névoa e Som, diálogo de Status. Água, Sonhos, Raposa e Eclipse foram importadas, sem uso de Forma; abas Habilidades e Config do Slayer não foram abertas.

## v0.12.4 — 2026-11-16 — Respirações do PDF V25.1: dados corrigidos e Som, Sonhos, Raposa e Eclipse automatizadas

- **Fonte:** Vento, Água, Chamas, Raposa, Eclipse, Som e Sonhos passam a seguir o PDF oficial Night Assassin's V25.1 (decisão do operador, exceção à regra do "mais atual"). Eclipse vem do Beginning Hour.
- **Leva 1, dados:** `data/breathing-truth-pdf-v251.json` (58 formas) e `tools/fix-breathing-structure.mjs` corrigiram 119 campos de `catalogs/breathing.json`: custo por nível (antes o do nível 1 se repetia nos quatro, e a ficha cobrava PDR errado), `tipo_manobra` "Não informada" e níveis indisponíveis que apareciam liberados. "Corrigir Respirações" agora também refresca, em Itens já canônicos do mundo, só `tipo_manobra`, `nivel_req`, `tem_nvlN` e `nvlN_custo` (descrição e dados do jogador intactos).
- **Leva 2, automação:** Som, Sonhos, Raposa e Eclipse migram para o pipeline canônico (`scripts/{sound,dream,fox,eclipse}-breathing-data.mjs`, 4 + 10 + 10 + 5 formas). Cobram ação e PDR por nível, bloqueiam níveis indisponíveis e rolam o que cabe nas primitivas: dano (Sinos, Cordas Estridentes, Sinfonia Imortal, Estrela Cadente, Raio de Luz, Luz e Sombra, Cauda do Profeta, Fantasia Final), cura da Cauda Solar, Restrição de Movimentos da Cauda do Profeta e buffs do Silêncio e do Mar de Memórias. Salvaguardas de alvo, clones, domínios, vínculos com aliado, o sacrifício da 9ª Forma da Raposa e o campo do Eclipse Verdadeiro ficam em texto na mensagem da Forma (a mesa resolve). Dano composto por tipo vai numa fórmula só; no Sinfonia Imortal o Cortante só vale se o Acerto passar. As passivas Troca Equivalente e Olhos Escarlate só avisam que são passivas. Eclipse Verdadeiro: o PDF não informa custo, o módulo mantém 1 PDR.
- **Buffs de Respiração passam a funcionar:** a primitiva `buff` só gravava a flag `buffs` e nada a lia. Agora guarda rodada de início e de expiração, aceita bônus por atributo (`@sab + @car`) e entra em Acerto, Esquiva, Bloqueio e Dano fixo pelo agregador de bônus (`scripts/breathing-buffs.mjs`, lido em `hit-service`, `roll-service` e `damage-service`; sem a flag nada muda). Expira por rodada de combate. A primitiva de cura também resolve `@fdv`.
- **Fora desta versão:** Chamas, Vento e Água seguem na rota antiga (só os dados estruturais foram corrigidos; dano e efeitos não foram comparados com o PDF).
- Testes: `breathing-structure-pdf` (89), `breath-migration-structure` (5), `breathing-buffs` (11) e `breathing-wave2-data` (79); `node --test` completo verde. GitNexus marcou risco crítico por tocar `rollHit`, `rollDamage` e `rollTest` (uma linha cada; lista vazia sem buff). **Sem validação no Foundry.**

## v0.12.3 — 2026-11-16 — ficha de NPC: painel de vida, notas e Respiração da Recuperação

- **Ficha de NPC redesenhada.** Corpo reorganizado na ordem de uso: Vida, ajuste manual (recolhido), Atributos, Combate, Armas, **Notas** e **Configuração** (recolhida e só para GM, com atributos base, PDV/PDR base, nível da Recuperação e Bônus Fixos). A aba "CONFIGS/DADOS" saiu.
- **Painel de Vida:** botões **DANO** e **CURAR** pedem o valor num diálogo e usam o relay existente (`applyOniDamage` e `applyHealTo`, que já mapeiam NPC para `npc_pdv_dano` e `npc_pdv_curado`); **RECUPERAÇÃO** chama a macro de compêndio `NARecovery000001`. API nova: `module.api.openNpcVitals({ actorUuid, mode })` (`scripts/npc-vitals-service.mjs`).
- **Notas:** Personalidade, Tom / Maneira de falar e História / Contexto saíram da ficha; entra `npc_notas`, campo novo e vazio. O texto antigo continua salvo nas keys `npc_personalidade*` do ator, só não aparece.
- **Respiração da Recuperação no NPC:** dropdown `npc_recuperacao_nivel` (Sem Respiração, Nível 1 a 14). `recovery-breathing-service.mjs` escolhe as keys por `actorKind`: o NPC lê `npc_*` e grava a cura em `npc_pdv_curado` e `npc_pdr_recuperado`; o Slayer não mudou. A tabela de dados e CDs é a mesma. O NPC pode usar a técnica com 0 PDV (não há fluxo de Vida e Morte para NPC); a Última Chance automática continua só no Slayer.
- Correção de caixa nos rótulos ("RECUPERADO", "Bloqueio"). `templateSystemUniqueVersion` 3711888120 → 3711888121.
- Testes: `tests/npc-sheet-vitals-recovery.test.mjs` (12) e `tests/distribution.test.mjs` atualizado; `node --test` 1354/1354. SPEC em `specs/2026-11-16-ficha-npc-recuperacao.md` (a pasta `specs/` é ignorada pelo git).
- **Sem validação no Foundry.** Reimportar o template do NPC no mundo e testar DANO, CURAR e RECUPERAÇÃO (níveis 1, 7 e 14). `build/` e `packs/` não foram regenerados.

## v0.12.2 — 2026-11-03 — HUD de Item, perfis de dano e criador de Items

- HUD de armas agora oferece rolar ataque, rolar dano, salvar perfil de dano no próprio Item e recarregar munição quando aplicável.
- Perfil `na_dano_perfil` valida entradas e fórmulas antes de persistir; presets do Actor continuam disponíveis.
- Controle GM ganhou **Criar Item do catálogo**, usando o Compêndio canônico e preservando o template do mundo.
- Runtime expõe planos testáveis para Usuário de Duas Respirações e Companheiro de Oni, sem inventar efeitos fora do catálogo.
- QA renderizado no Foundry v14.367 ainda é necessário para fechar a HUD e o fluxo de criação.

## v0.12.1 — 2026-11-03 — armas normais completas e correção de NPC

- `armas-slayer` passa a publicar as 26 armas normais canônicas do catálogo; as 17 armas especiais continuam no catálogo interno.
- NPCs deixam de herdar o bloqueio de Vida e Morte do Slayer quando Actors antigos carregam essa key legada; Status explícito continua bloqueando ações normalmente.
- Regressões adicionadas para o contrato de NPC e cobertura integral do pack de armas.
- Validação: `node --test` (1324/1324), testes focados de armas (60/60), build com 26 Items normais + 2 templates.
- Gate pendente: QA renderizado/runtime no Foundry v14.367 após instalar a release.

## v0.12.0 — 2026-11-01 — bônus, recuperação, ações, Status e Manobras

- Bônus Fixos agora cobrem Acerto, Bloqueio, Esquiva, Percepções, Social, Iniciativa, Dano, PDR máximo e Testes nos quatro templates de Actor; a auditoria GM lista as fontes e fecha corretamente no `DialogV2`.
- Reset automático de ações usa o ID do Actor, restaura ações por turno/rodada e recupera 1 Fôlego; falhas de atualização ficam registradas no console.
- Respiração da Recuperação foi substituída pela tabela de personagem 1–14, com estado por combate, máximos de PDV/PDR, crítico, fadigas, efeitos adicionais e Última Chance.
- NPC passou a expor gerenciamento e resumo de Status com o contrato `status_slayer_*` usado pelo motor.
- Catálogo e gerenciador de Manobras de Combate foram adicionados, com Fôlego separado das ações, marcadores e efeitos pendentes integrados às rolagens. O texto de origem forneceu 26 manobras nomeadas.
- Testes: `node --test` (1323/1323).

## v0.11.97 — 2026-10-28 — pele de Item e fórmula da Forma

### 2026-10-28 — fórmula da Forma na sintaxe do CSB

- `tem_requisito != true && tem_requisito != 1` usava `&&`; o parser do CSB é
  mathjs e rejeita a expressão (`Value expected`), derrubando o campo Requisito e
  enchendo o console a cada Forma aberta. Passa a usar `and`.
- Fonte e catálogos corrigidos; o pack de Respirações regenerado carrega a fórmula
  nova. As 15 Formas do mundo tiveram o `system.body` migrado no lugar, sem
  reimportar (registro em `output/world-backup/20261028-formula-migration.json`).
- Teste novo varre `src/templates` e `catalogs` e proíbe `&&`/`||` em
  `visibilityFormula`/`editableFormula`. 1320/1320.

### 2026-10-28 — pele das fichas de Item volta a aplicar

- `tagItemSheet` tratava `HTMLElement` como jQuery (`element[0]`). Num `<form>`,
  `form[0]` é o primeiro input: `na-sheet`/`na-item` iam para o input e a janela
  ficava sem pele desde a 0.11.88.
- `sheetElement()` usa o `HTMLElement` direto e só desembrulha objeto indexável
  (jQuery). A ficha de Item recebe o acento e o fio do header de novo.
- Regressão com form falso em `tests/item-sheet-skin.test.mjs`; 1319/1319.
  Verificado no mundo com a 0.11.96: classes no form aplicam `#d8b45d` e o fio de 3px.

## v0.11.96 — 2026-10-28 — pele do Actor religada

### 2026-10-28 — pele do Actor religada

- A v0.11.95 tirou `tagNightAssassinsSheet` dos hooks e deixou as regras `.na-sheet`
  sem classe: a ficha do Actor voltou ao visual do CSB e os textos dos templates
  perderam fonte e cor.
- `renderActorSheet`, `renderActorSheetV2` e o ramo de Actor do `renderApplicationV2`
  voltam a marcar `.na-sheet` (e a classe do tipo) na ficha.
- Teste de regressão invertido para exigir os hooks. Testes: 1318/1318.
  **Gate renderizado no Foundry: pendente.**

## v0.11.95 — 2026-10-28 — cancelamento de testes e rollback seguro da skin de Actor

- Corrigido o cancelamento do diálogo de Teste de Atributo: DialogV2 não transforma
  mais "Cancelar" em uma rolagem e o serviço recusa a ação legada `cancel`.
- Skin visual do Actor desligada até validação renderizada no Foundry; classes de texto
  continuam escopadas a `.na-sheet` e a pele das fichas de Item permanece ativa.
- QA Foundry 14.367 com o Actor `LLM`: cancelamento deixou mensagens em 199 e rolagens novas em 0; console sem erros.
- Testes: `node --test` 1318/1318; sem reimportação de templates ou mutação de dados do mundo.

## v0.11.94 — 2026-10-26 — caixas de tipo e atributo visíveis no diálogo de dano

### 2026-10-26 — estado marcado legível no diálogo de dano

- Chips de atributo e tipo de dano marcados ganham fundo dourado sólido, texto escuro e ✓.
  Antes o marcado era um dourado a 18% sobre o fundo escuro e passava por desmarcado na mesa.
- Verificado num harness com o `foundry2.css` do Foundry 14.367 e o JS do módulo (Playwright):
  VIT, INT, Cortante e Ferida marcam e ficam distintos. Teste em `tests/ui-regressions.test.mjs`.
- Testes: `node --test` 1315/1315. Sem validação no mundo real (outros módulos não entraram no harness).

## v0.11.93 — 2026-10-26 — Bônus Fixos, Kekkijutsu no Oni e fichas reorganizadas

### 2026-10-26 — Bônus Fixos nas fichas, Kekkijutsu no Oni e Ferida no PDV do Oni

- Slayer, Oni, Oni Minion e NPC ganham o bloco **Bônus Fixos** (Acerto, Dano, Defesa/Testes).
  Acerto soma em todo Acerto; Dano soma em toda rolagem de dano;
  Defesa/Testes soma em Bloqueio, Esquiva e testes de atributo e
  aparece como "Bônus da ficha" no diálogo e no chat. Ficha sem as keys soma 0.
- Ficha de Oni volta a ter a lista **Kekkijutsu** (rank, PDK, dano, alcance e botão Usar);
  itens antigos sem `inventario_categoria` entram pela key `kekki_nome`.
- PDV atual, máximo e barra do Oni descontam `pdv_oni_dano_ferida`, como no Slayer; antes o
  dano de Ferida no Oni era gravado e não aparecia no PDV.
- Fichas reorganizadas pela ordem de uso (Slayer, Oni, NPC): PDV e PDR/PDK lado a lado no
  topo; atributos com a linha de temporários embaixo, num painel só; botões de combate antes
  das listas; Bônus Fixos; Armas/Formas ou Kekkijutsu; Status e Vida e Morte recolhíveis.
  As 18 perícias do Slayer vão para a aba **Perícias**. Espaçadores vazios saem; nenhuma key
  muda (teste `tests/sheet-layout.test.mjs`).
- Dano no Slayer: `applySlayerDamage` devolve `appliedDamage`. O aviso "recebeu N de dano"
  mostrava sempre 0, e o Calor das Chamas lia o dano acumulado em vez do golpe.
- Diálogo de dano: o ajuste de altura parava com `TypeError` (`setPosition`) depois de fechar.
- Templates de ator com `templateSystemUniqueVersion` +1: **reimportar** as quatro fichas.
- Testes: `node --test` 1314/1314. **Sem validação no Foundry.**

## v0.11.92 — 2026-10-26 — exclusão de preset no diálogo de dano

### 2026-10-26 — exclusão de preset no diálogo de dano

- O seletor de presets agora oferece **Excluir preset** após uma seleção válida.
- A confirmação é inline, sem abrir outro `DialogV2`; cancelar não grava e o
  diálogo permanece aberto após a exclusão.
- Persistência relê o estado atual do Actor e remove somente o ID confirmado.
- O botão de excluir não aparece no modo de edição de preset, onde não há painel
  de confirmação.
- Testes: `node --test` 1303/1303. **Sem validação no Foundry.**

## v0.11.91 — 2026-10-25 — Recuperação, Descanso, dano escolhido nas Respirações e layout dos itens

### 2026-10-25 — dano da Forma escolhido pelo jogador e guardado

- Vento, Chamas, Pedra e Neve: o diálogo da Forma traz "Dano da Forma" preenchido com o valor guardado do nível (`nvlN_dano`, que nasce com o da tabela). Trocar vale na hora e fica salvo no Item; fórmula livre com `@atributo`, validada antes de gastar PDR ou ação.
- Só o dano base muda: Calor, Metal, Marca, derivados, custo, status e efeitos seguem automáticos. A troca alcança golpe extra e efeito pendente da mesma Forma e o dado repetido do Vento com investimento. Metal não tem dano de Forma (são estados); Água e Névoa ficam como estavam.
- `scripts/breath-damage-choice.mjs` (novo); a Pedra recebe o dano pela rota canônica (`damageOverride`).

### 2026-10-25 — Respiração da Recuperação conforme a regra

- Sinfonia soma VIT×2 e FDV×2 e zera toda a Exaustão; Expurgo dá PDV temporário (o maior fica), remove Fadiga Espiritual e rola o reteste contra Envenenamento ou Paralisia; Choque deixa com exatamente 1 PDV e cria o status Choque Adrenérgico (ignora Exaustão por 1–2 rodadas, inclusive deslocamento e o Vulnerável da Exaustão 6).
- Fadiga Espiritual corta o PDR recuperado pela metade; passiva Autocontrole Celular dá Vantagem em VIT com Envenenamento ou Hemorragia.
- Diálogo só com as Formas do nível e a CD; resumo no chat; sem exigência de canvas.
- PDV temporário (`pdv_slayer_extra`) absorve o dano antes do PDV.

### 2026-10-25 — Descanso

- PDV temporário acaba no Descanso Completo e na Recuperação Profunda.
- Descanso de Oni: Campo dá metade do PDK e 1d4×VIT; Completo e Profunda enchem PDV e PDK; com Regeneração Suprimida recupera PDK mas não PDV. Registro antiabuso do Oni em flag do ator. O botão Descanso do Controle GM aceita Oni.

### 2026-10-25 — layout completo dos templates de item

- Arma e arma especial: cabeçalho em 4 colunas (nome em Orbitron, faixa de combate dano/crítico/alcance na cor do item, detalhes, propriedades/requisito). Especial: atributos do portador numa linha, Vínculo e Estado em 4 colunas, ações da Dupla Alma numa fileira de botões.
- Kekkijutsu: cabeçalho em 4 colunas; Potenciação recolhida.
- Corrige a v0.11.90: Efeito da Forma desalinhava em nível desligado; títulos recolhíveis seguiam em caixa-alta (seletor não casava com o DOM do CSB).
- **Exige reimportar os templates no mundo.**
- Testes: `node --test` 1298/1298. **Sem validação no Foundry.**

## v0.11.90 — 2026-10-25 — testes de atributo com bônus visíveis, templates de item e macros finas

### 2026-10-25 — a ficha passa a rolar pelo serviço completo, com cada bônus nomeado

- **Causa encontrada:** as 4 fichas (Slayer, Oni, Oni Minion, NPC) chamavam a macro legada "Teste de Atributo" (`na-roll-mode.js`, 265 linhas), que só aplicava status. O `rollTest` do módulo, com bônus derivados (Habilidade Especial), Respirações em Bloqueio/Esquiva (Ondulação, Metalizado, Neblina, Coração de Gelo), gasto da Vantagem de Duro como Aço, Fôlego no 20 natural de defesa e interceptação de Chamas, não era chamado por nenhum template.
- A macro vira adaptador de 20 linhas para `rollTest` (mesmo ID, nome e pasta: os templates não mudam).
- O diálogo de teste ganha **Bônus automáticos**: cada parcela com nome e valor, avisos que não viram número (Vantagem de Duro como Aço, Coração de Gelo +2 se houver CD) e prévia da fórmula ao vivo, já com tudo somado. O campo manual vira "Bônus situacional (manual)".
- Chat: `Bônus:` mostra só o manual, `Derivados:` nomeia cada bônus, e o atributo secundário sai com o nome certo (antes repetia o primário). Texto do chat e do diálogo escapado.
- "Defendeu?" só é perguntado no Bloqueio com a interceptação de Chamas pronta, o único caso em que a resposta tem efeito.
- A fórmula final não mudou; os testes que a fixam seguem iguais.

### 2026-10-25 — fase 2 dos templates de item

- Títulos e botões em caixa normal nos 4 templates; o bloco ITENS anula a caixa-alta que a ficha de ator força em título, aba, botão e `.na-sheet-text`.
- Kekkijutsu abre com o Dano. Arma especial: Resistência e Consequência da Dupla Alma nascem recolhidas; o Despertar segue só da Yamato.
- Forma: custo, dano e status do nível desligado (`tem_nvlN`) ficam ocultos; a caixa e o efeito continuam visíveis (a caixa vive dentro do painel do nível, e 11 Formas têm efeito em nível desligado).
- `templateSystemUniqueVersion` sobe nos três templates que o têm. **Exige reimportar os templates no mundo**; Items já criados guardam o template antigo.
- `tests/item-template-keys.test.mjs`: nenhuma `key` dos 4 templates pode sumir (base congelada antes do redesenho).

### 2026-10-25 — macros pesadas viram adaptadores

- "Usar Forma de Respiração": 131 → 19 linhas; a resolução do Item vai para `scripts/breath-form-launcher.mjs` (API `launchBreathForm`), com o rótulo do seletor agora escapado.
- "Marca do Caçador": 428 → 7 linhas; o fluxo foi movido sem alteração para `scripts/slayer/hunter-mark-dialog.mjs` (API `openHuntersMarkDialog`).
- README e AGENTS: menu de Ferramentas do GM, 13 macros, catálogos internos, CSB 6.1.2.
- Testes: `node --test` 1265/1265. **Sem validação no Foundry.**

## v0.11.89 — 2026-10-25 — menu de ferramentas do GM e Compêndio enxuto

### 2026-10-25 — menu de ferramentas no Controle GM; 11 macros soltas saem do Compêndio

- O Controle GM ganha o menu "Ferramentas do GM" (`scripts/gm-tools.mjs`): um botão por ferramenta, agrupado em Personagem selecionado, Dupla Alma e Manutenção do mundo. Cobre Descanso, Status, Ações, Resistências, Vida e Morte, Recuperação, Estados avançados, Interlúdio, Regeneração Oni, Atributos por nível, as 4 de Dupla Alma, Diagnóstico de erros, Corrigir armas, Corrigir Respirações e Armas duplicadas (`weapon-duplicates-tool.mjs`, portada da macro, com confirmação por Item).
- Saem do Compêndio as 11 macros que nenhum template chamava: Diagnóstico de Erros, Regeneração Oni, Gerenciar Interlúdio, Corrigir Armas, Diagnosticar Armas Duplicadas, Corrigir Respirações, Atributos por Nível e as 4 de Dupla Alma. Os botões da arma especial já chamavam a API direto. As 12 macros restantes são chamadas por UUID de template; a 13ª é o launcher do Controle GM, sincronizado para o mundo. Cópias já arrastadas para o mundo continuam funcionando; a pasta "Armas e Armas Especiais" ficou vazia e foi removida.
- Os reparos de armas/Respirações e o diagnóstico de duplicatas validam GM dentro do próprio serviço, inclusive quando chamados diretamente pela API; a regressão destrutiva cobre cancelamento, confirmação individual e exclusão seletiva.
- Testes: `gm-tools` (16); contratos da Dupla Alma e da distribuição passam a validar o menu (as asserções do builder foram substituídas por equivalentes em `gm-tools.mjs`); o teste do painel de combate segue proibindo dados de ficha, agora fora do menu. `node --test` 1240/1240. Validado no Foundry 14.367 como GM: o menu renderiza 3 grupos e 18 botões e o Diagnóstico de erros abre; o pack foi reconstruído com 13 macros e 4 pastas. O fluxo de Armas duplicadas (dois diálogos encadeados) ainda não foi exercitado no Foundry. O `compareText(undefined)` que resta vem do template NPC antigo do mundo, que precisa ser reimportado.

## v0.11.88 — 2026-10-25 — dano livre, visibilidade, Compêndio enxuto e pele das fichas de item

### 2026-10-25 — pele das fichas de item ("a lâmina que muda de cor")

- **Causa encontrada:** a ficha de item do CSB 6.1 é ApplicationV1 (`EquippableItemSheet`) e o módulo só marcava ficha de Actor (`renderActorSheet`/`renderApplicationV2`). Arma, arma especial, Forma e Kekkijutsu abriam no visual cru do CSB.
- `scripts/item-sheet-skin.mjs` classifica o item pelos dados (robusto ao id de template remapeado no mundo) e marca a janela com `na-sheet na-item na-item--<arma|especial|forma|kekki>` e `na-item--resp-<respiração>`. Hooks `renderItemSheet` e `renderApplicationV2` (item nunca recebe a pele do Actor dono).
- CSS (bloco `ITENS`): um acento por item — arma dourada, especial azul/vermelho (Entidade/Demônio), Kekkijutsu vermelho, Forma na cor da sua Respiração (7 cores com contraste AA testado sobre o fundo). Fio de lâmina na barra de título, painéis sem sombra com o título no acento, números e fórmulas em mono, níveis 1–4 da Forma com marca crescente, blocos da Dupla Alma agrupados, foco visível e `prefers-reduced-motion`.
- **Templates JSON não mudaram:** o CSS mira a `key` dos componentes, que o CSB já aplica como classe. Nenhuma `key` em risco e nada a reimportar; basta atualizar o módulo.
- `tests/item-sheet-skin.test.mjs` (7). `node --test` 1222/1222. **Não renderizado:** Foundry desligado nesta sessão.

### 2026-10-25 — dano com fórmula livre e visibilidade que funciona

- **Fórmula livre por entrada:** o campo de dados do diálogo de dano aceita qualquer fórmula do Foundry (`2d6+1d4`, `4d6kh3`, `1d8 + @for`). `@vit @dex @for @car @fdv @int @sab` usam o valor da ficha (negativo entra entre parênteses); o fixo e os atributos marcados continuam somados depois. A prévia marca em vermelho a entrada que o `Roll.validate` do core recusa, e o serviço avisa "Entrada N: fórmula inválida" antes de gastar ação ou recurso.
- **Visibilidade no dano:** o rodapé ganhou o seletor Público / Privado (GM) / Cego / Só para mim, que começa no modo atual do chat.
- **Correção (bug real, v14):** o `ChatMessage#_preCreate` do 14.367 só aplica `options.messageMode`. Dano e Respiração mandavam `messageMode` dentro dos dados da mensagem; Acerto e testes de atributo mandavam `rollMode` dentro do `messageData` do `Roll#toMessage`. Todos eram descartados, e o seletor "Visibilidade da rolagem" do Acerto e dos testes nunca teve efeito. Agora todos usam `options.messageMode`; a Dupla Alma deixou de ler a configuração `core.rollMode`, depreciada no v14.
- Fonte única em `scripts/damage-formula.mjs` (substitui as duas cópias de `buildEntryFormula`, do diálogo e do serviço). Testes: `tests/damage-formula.test.mjs` (7) e regressões em `damage-service` e `hit-service`; o teste antigo que conferia `chatData.messageMode` validava o próprio bug e foi corrigido.
- Verificação: `node --test` 1187/1187. **Sem validação no Foundry.**
- Acerto e testes de atributo deixam de abrir em "Público" fixo: os três diálogos usam o mesmo seletor (`messageModeOptionsHtml`) e começam no modo atual do chat. Sem isso, a correção acima faria um GM com o chat em privado rolar público sem perceber.

### 2026-10-25 — armas especiais e Respirações fora do Compêndio

- **Decisão do operador:** o Compêndio deixa de mostrar as 17 armas especiais e as Formas de Respiração. Os dois packs continuam declarados (UUIDs preservados) e passam a publicar só os templates: `night-assassins-armas-slayer` = 4 armas normais + `NAWeaponTpl00001` + `NASpecialWeaponTpl00001`; `night-assassins-respiracoes` = `NABreathTpl00001`. Conferido por `fvtt package unpack`.
- **Mecânica preservada por catálogo interno** (gerado pelo build, versionado e no ZIP, carregado sob demanda por `import()`): `catalogs/special-weapons.json` (17 armas) alimenta a hidratação da Dupla Alma, que antes buscava a arma no pack e pararia com "Arma não encontrada no Compendium oficial"; arma do mundo fora do catálogo mas com dados `dupla_alma_*` segue funcionando. `catalogs/breathing-items.json` (47 Items, 7 pastas) alimenta o reparo "Corrigir Respirações" e o hub: ao abrir uma Respiração sem Formas na ficha, o módulo importa as Formas uma vez (`createEmbeddedDocuments`, Items reais para o encadeamento de ataque), com o template de Forma do mundo ou, para o GM, importado do pack com `keepId`.
- **"+ Respiração" removido do diálogo de dano**, junto com a leitura do pack no `buildDamageCatalogs`; dano de Forma entra pela fórmula livre ou pelo uso da Forma.
- Builds gravam os catálogos de forma atômica e só quando o conteúdo muda (rodam dentro da suíte). `release.yml` confere os dois catálogos no ZIP.
- Testes: `special-weapon-catalog` (4), `breathing-catalog` (5), reparo sem pack; `item-catalogs`, `weapon-rank-formulas` e `special-weapon-awakening` passam a validar a união pack + catálogo, sem asserção removida, mais o contrato novo de cada pack. `node --test` 1206/1206 em três rodadas. **Sem validação no Foundry.**

## v0.11.87 — 2026-10-24 — capa do módulo e README

- O `module.json` declara `media` do tipo `setup` apontando para `assets/media/module-cover.webp`; a pasta `assets/media/` passa a ser publicada no `module.zip` e o `release.yml` confere o arquivo. Teste de distribuição valida tipo, prefixo `modules/<id>/` e existência do arquivo.
- `README.md` atualizado para a 0.11.87, com o caminho oficial da capa, numeração da instalação corrigida e troubleshooting do erro `compareText`/`equalText`.
- Capa definitiva publicada: WebP 1672×941, 367 KB. O arquivo colocado pelo operador era um PNG de 2,7 MB com extensão `.webp`; foi reencodado para WebP real (375.814 bytes) antes do release.

## v0.11.86 — 2026-10-24

Inclui o que estava em "Não lançado" desde 2026-10-13.

### 2026-10-24 — estabilidade do Controle GM e segurança operacional

- O mundo passa a sincronizar somente o launcher **Night Assassins Controle GM**. As 24 macros canônicas continuam no Compendium para preservar UUIDs usados pelas fichas; cópias mundiais antigas não são apagadas, evitando quebrar hotbars.
- O launcher GM não depende mais de `canvas.ready`, e o serviço aguarda o `DialogV2.render({ force: true })`; a validação `game.user.isGM` permanece no launcher e no serviço.
- O template NPC e os geradores Slayer/Oni agora testam `item.inventario_categoria` antes de chamar `equalText`, eliminando a causa dos erros `compareText(undefined)` registrados em `docs/bugs/Log24-10-26.md`. O compêndio `night-assassins-templates-de-ficha` foi regenerado a partir dos templates corrigidos.
- O Controle GM respeita a largura útil em viewports estreitos. As fontes locais, `font-display: swap` e ausência de `@import` externo permanecem cobertas por teste.
- Adicionados `SECURITY.md`, instruções locais atualizadas e roteamento ai-memory gerenciado para Claude/Codex.
- `module.json` passa a usar título e label sem travessão (decisão do operador); `tests/distribution.test.mjs` acompanha o texto novo.
- Regressão local: 1177/1177 testes. Gate visual/runtime no Foundry 14.367 pendente.

### 2026-10-18 — Marca do Caçador no pipeline e auditoria de criação de arma

- **Crítico Marcado:** com a Marca ativa e um alvo Oni selecionado, a margem de crítico passa a ser a menor entre a da arma e a da Marca (19; 17 com 3 ou mais anos queimados; 18 para o Nascido Marcado). Antes o macro gravava `marca_critico_margem` e nada lia. Sem alvo Oni selecionado vale a margem da arma (a regra v6 só reduz contra Onis).
- **Frequência Cardíaca Elevada:** com a Marca ativa, a Ação de Ataque ganha 1 ataque adicional por turno de combate (`rollCount + 1` no `hit-service`), exceto em Ação Completa e com técnica de Respiração pendente. Limite conhecido: com arma Nitoryu/Ryōtō o adicional segue a regra de 2º golpe (sem FOR/DEX).
- **Overdrive do Nascido Marcado:** o diálogo de ativação oferece 0 a N anos de vida (N = vida restante), +1d20 por ano, que entram no Dano de Ferida; ao encerrar, descontam a vida e acumulam 1d6 necrótico por ano.
- **Exaustão 1 do Nascido Marcado** quando a Intensidade total passa de ⌈nível de Respiração ÷ 2⌉; **−1 ano de vida por ativação** para a Marca normal de quem tem Marca do Destino nv12 (sem somar 1d6). Exaustão e necrótico continuam sendo avisos no encerramento, como já eram.
- Lógica pura em `scripts/slayer/hunter-mark.mjs` (exposta em `api.huntersMark`); o macro deixou de gravar `marca_critico_margem` e `marca_ataque_extra`. `tests/hunter-mark.test.mjs` (19 testes).
- **Armas duplicadas "do nada":** nenhum código do módulo cria Item de arma (varredura de `createEmbeddedDocuments`, `Item.create`, `createDocuments`, `duplicate`, `importFromCompendium`). Em vez de chutar um conserto, `scripts/weapon-creation-audit.mjs` registra a origem (`_stats.duplicateSource`, `_stats.compendiumSource` ou desconhecida) sempre que uma arma ganha uma cópia de mesmo nome no mesmo Actor, com o marcador `[NA-ARMA-DUP]` no Registro de Erros, e avisa o GM só quando a origem é desconhecida. Não apaga nada (duas armas iguais podem ser legítimas, ex.: Nitoryu). `tests/weapon-creation-audit.test.mjs` (10 testes). A causa ainda é desconhecida; a próxima ocorrência vai dizer de onde veio.
- Verificação: `node --test` 1172/1172. **Sem validação no Foundry.**

### 2026-10-13 — diálogo de dano: altura, rodapé e contraste

- Causa raiz do rodapé cortado (tentado em v0.11.82 e v0.11.84 sem validar no Foundry): no `DialogV2` o `form.dialog-form` fica entre `.window-content` e `.dialog-content`, é flex-column com overflow visível e nunca recebeu `min-height: 0`. Com 2+ entradas os botões `Rolar`/`Cancelar` saíam da janela. Removido o `height: calc(100vh - 40px)` e estilizada a cadeia inteira (form, conteúdo, diálogo, lista); só a lista de entradas encolhe e rola.
- A janela acompanha o conteúdo: `ResizeObserver` chama `setPosition({ height: 'auto' })` e o core mantém o `top` dentro do viewport. Janela redimensionada à mão (altura numérica) não é alterada.
- Layout compacto: preset e nome na mesma linha, crítico no rodapé, entrada de 201 para 126 px, atributos e tipos de dano como chips marcáveis (a checkbox segue no DOM, com foco visível) e fórmula total com teto de ~3 linhas.
- Contraste: Força (`#C1000C`) de 2,99 para 6,81:1 via piso de luminosidade OKLCH (a paleta da ficha não muda); checkbox "Foi crítico?" ganhou borda (estava a 1,19:1 contra o fundo).
- CSS: as três camadas do diálogo (v1, v2 e compacta) viraram um bloco só; removidas regras mortas (`.na-entry-header`, `.na-dano-tip`) e o `transition: all`; 19 declarações sobrescritas pelo mesmo seletor (quase todas do painel do GM) foram eliminadas, com equivalência provada no CSSOM do Chromium (466 seletores, 5402 propriedades finais idênticas).
- Fontes empacotadas: Orbitron e Rajdhani (subconjunto `latin`, SIL OFL 1.1, ~73 KB, origem e hashes em `assets/fonts/SOURCES.md`) com `@font-face` e `font-display: swap`. O `@import` do Google Fonts saiu: o Foundry não bate mais em `fonts.googleapis.com` ao abrir (1 requisição externa para 0, medido no harness).
- Pacote: `catalogs/breathing.json` (2,35 MB, lido só pelas ferramentas de build) deixa de ir no `module.zip`; o `release.yml` passa a zipar `assets/fonts` e a falhar se o catálogo reaparecer no pacote.
- Template Slayer: o bônus de PDV do **Tsuyoi** caía no `default 0` do `switchCase` nos níveis 13 e 14 (o dropdown `nvl_pj` vai até `nvl_14` e a fórmula parava no 12). Agora mantém +3 do nível 6 em diante, nas duas cópias da fórmula (`slayer-template.json` e `csb-import-slayer-template.json`). Níveis 1–5 (+2) e 6–12 (+3) seguem a anotação do operador em `docs/Habilidades Especiais.md`; 13–14 é a continuação do último patamar. `tests/slayer-gift-formulas.test.mjs` avalia as fórmulas dos Dons (Tato, Visão, Tsuyoi, Marechi, Ōketsu) para todo nível do dropdown. Exige reimportar o template no mundo.
- Armas: o reparo em lote ("Corrigir armas", `repairSlayerWeaponItems`) **recarregava a munição gasta** do Caçador: `weaponRepairChanges` devolvia `arma_municao_atual` ao valor do catálogo (Arco Longo 2 → 12, Revólver 2 → 12), a cada execução do macro. Agora a munição do Item é preservada e só é limitada à capacidade; Item sem valor próprio recebe o do catálogo. Cobertura em `tests/weapon-ammo-preservation.test.mjs` (5 dos 8 testes falhavam antes).
- Regressão local: `1143/1143` testes, 181 suítes (29 novos: diálogo de dano, `tests/font-assets.test.mjs`, `tests/slayer-gift-formulas.test.mjs` e `tests/weapon-ammo-preservation.test.mjs`; a asserção que exigia o `height` fixo foi trocada pelo contrato novo e falha contra o CSS antigo). Medido em harness com o CSS real do core 14.367 a 1366×768 e 1920×1080. Gate Foundry v14 pendente; o `✓` da checkbox e o `release.yml` (zip com fontes, sem `breathing.json`) não foram exercitados fora do harness.
## v0.11.85 — 2026-10-08 — pipeline canônico de Formas + leva Pedra

- Formas migradas executam pelo pipeline canônico: valida nível/PDR, consome ação e custo, rola acerto e resolve o dano da arma + técnica na mesma rolagem, aplica as primitivas do nível e registra o efeito no chat. Cancelar o Acerto não consome ação, PDR nem feeds.
- Respiração da Pedra é a primeira leva: a passiva (Quebra + Sangramento) segue automatizada; Reflexão e Resiliência passam a texto; a 1ª Forma usa `semAcerto` (dano direto, sem rolagem de Acerto).
- Novos módulos: `breathing-contract` (dado canônico), `breathing-primitives` (as 6 primitivas) e `breathing-pipeline` (caminho único); motores por Forma da Pedra removidos (saldo líquido −942/+576 nas linhas).
- Regressão local: `1114/1114` testes, 180 suítes. Gate Foundry v14 pendente.

## v0.11.84 — 2026-09-29 — rodapé fixo no diálogo de dano

- O diálogo de dano agora limita a altura ao viewport e mantém `Rolar`/`Cancelar` fora do scroll das entradas.

## v0.11.83 — 2026-09-29 — publicação dos nomes e pastas corrigidos

- O gerador publica nomes de Formas sem travessão artificial.
- A pasta técnica das Chamas deixou de aparecer como “Interno — ...”.

## v0.11.82 — 2026-09-29 — templates de Items e rodapé do dano

- Corrigida a inversão dos nomes das Formas de Pedra: português em `name`/`nome_forma`; japonês apenas em `nome_jp`, oculto no template.
- Removido campo vazio do template de Respiração e ocultadas caixas vazias dos templates de arma normal/especial.
- Corrigido o `DialogV2`: só a lista de entradas rola; `Rolar` e `Cancelar` permanecem no rodapé visível.
- Removidos travessões artificiais dos rótulos do diálogo.

## v0.11.81 — 2026-09-28

- Entradas de dano compactas: uma barra por entrada (`[n] ação · dados · +fixo · origem · ✕`) + chips micro de atributos/tipos; palco com teto de 40vh e scroll interno — o diálogo não cresce mais com 2+ entradas.
- Corrigido: o pop-up de dano "quebrava a HUD e diminuía os dados" porque a v0.11.80 o abria como **não-modal** (janela no fluxo do `#interface` espreme sidebar/dice tray). Voltou a `modal: true` (top layer) e largura 720.
- Botão **Gerenciar** removido do diálogo de dano (último modal aninhado); a gestão fica no painel da Respiração e na API.
- Salvar/arma/Respiração seguem como painéis inline (sem diálogo dentro de diálogo).
- Regressão local: `1088/1088` testes, 173 suítes. Gate Foundry v14 pendente.

## v0.11.80 — 2026-09-28

- Corrigido: salvar o preset travava o diálogo ("quebra a hud e não deixa rolar"). "Salvar como preset", "+ Dano da arma" e "+ Respiração" viraram painéis inline; o diálogo de dano agora é não-modal; nenhum diálogo aninhado.
- A origem do dano aparece: ao adicionar uma Forma ou arma, o nome do ataque é preenchido (se vazio) e cada entrada mostra seu `source`.
- `buildDamageCatalogs(actor)` monta os catálogos de arma e de Forma (fallback ao Compêndio só para Slayer).
- Regressão local: `1088/1088` testes, 173 suítes. Gate Foundry v14 pendente.

## v0.11.79 — 2026-09-28

- Corrigido: a ficha do Slayer (e o seletor do diálogo) estava sem as Respirações porque `PUBLISHED_BREATHINGS` foi reduzido a Chamas no piloto do hub (v0.11.75). Publicadas de volta as 6 com motor dedicado: Chamas, Metal, Neve, Névoa, Pedra e Vento (Água segue fora, sem service).
- Botão **+ Respiração** cai no Compêndio `night-assassins-respiracoes` quando o Actor não porta as Formas, listando as Formas publicadas sem exigir importação.
- Custos de nível não numéricos do catálogo ("variável", "-") passam a ser publicados como 0.
- Regressão local: `1088/1088` testes, 173 suítes, zero falhas. Gate Foundry v14 pendente.

## v0.11.78 — 2026-09-28

- Botão **+ Respiração** no diálogo de dano: escolhe Respiração → Forma → Nível e adiciona as entradas de dano da Forma (fórmula, tipo e rótulo do nível escolhido).
- Catálogo de Formas do Actor (`buildBreathingDamageCatalog`) reaproveita o normalizador de técnicas; Formas passivas ficam de fora e o recurso é exclusivo de Slayer.
- Regressão local: `1087/1087` testes, 173 suítes, zero falhas. Gate Foundry v14 pendente.

## v0.11.77 — 2026-09-28

- Diálogo de dano e gerenciador maiores e coesos com o design system do módulo (Orbitron/Rajdhani, dourado/sangue, fundo ritual); escala tipográfica e controles ampliados.
- Preset agora guarda o **custo de PDR/PDK** (`resourceCost`) e o **nome da Respiração usada** (`breathing`); aplicar um preset restaura o custo.
- Botão **+ Dano da arma** monta as entradas de dano a partir das armas do Actor, com seletor de arma/perfil e preservação do `attackIndex` (golpe).
- Cabeçalho do diálogo mostra chips de Respiração e arma; as rotas de dano de Respiração passam o nome da Respiração.
- Gerenciador vira lista de cards com nome, chips de grupo/Respiração/custo, contagem de entradas e seleção; ações Novo/Editar/Excluir/Fechar.
- `dano_presets` sobe para versão 2; presets v1 são lidos e completam os novos campos na próxima gravação.
- Regressão local: `1085/1085` testes, 173 suítes, zero falhas. Gate visual/runtime no Foundry 14.367 pendente.

## v0.11.76 — 2026-09-28

- Presets de dano registráveis pelo usuário: o jogador salva ataques completos (nome + grupo + até 8 entradas de dado/fixo/atributos/tipos) na própria ficha e os reutiliza na macro de dano.
- Grupos `Normal` (classes, itens e passivas) + as sete Respirações + grupo livre. A única mecânica que permanece por Respiração são passivas e acumuladores (`resp_passivas_estado`); custo, ação, calor, crítico e passivas seguem oficiais.
- Diálogo de dano ganhou seletor agrupado de presets, "Salvar como preset" e "Gerenciar"; o painel de todas as Respirações ganhou o botão "Presets de dano"; API `openDamagePresetManager`.
- Regressão local: 1084/1084 testes, 173 suítes, zero falhas. Gate visual/runtime no Foundry 14.367 pendente.

## v0.11.75 — 2026-09-15

- Corrigido o Item hub da Respiração das Chamas, que herdava o corpo de uma Forma individual e falhava ao renderizar no CSB v14.
- O hub agora usa um corpo próprio mínimo com descrição e botão para abrir as Formas.
- Regressão local: 1073/1073 testes aprovados, zero falhas.

## v0.11.74 — 2026-09-15

- Corrigidos os IDs das pastas do Compêndio de Macros para o formato obrigatório de 16 caracteres do Foundry v14.
- Hotfix da v0.11.73, que impedia a inicialização do Foundry ao validar `NAMacroCombat01`.

## v0.11.73 — 2026-09-15

- Organizados os documentos do Compêndio de Arte em pastas de Respirações, Armas, Itens, Macros e Templates.
- Organizados os templates de ficha em pastas próprias para Slayer, Oni, Oni Minion e NPC.
- Mantida a publicação do hub único da Respiração das Chamas e removida a duplicação da macro interna do compêndio.
- Regressão local: 1072/1072 testes aprovados, zero falhas.

## v0.11.69 — 2026-09-06

- Corrigida a criação de atributos do Oni: depois de distribuir `4, 3, 2, 2, 1, 1, 1` ou os sete resultados de `1d4`, o jogador escolhe exatamente três características diferentes para receber `+1` cada.
- A seleção recusa característica repetida, incompleta ou inválida; cancelar não grava snapshot parcial.
- Os três bônus são persistidos no snapshot Oni de nível 1 e nas sete props de configuração Oni. O fluxo de criação Slayer permanece inalterado.
- Adicionadas regressões para pool padrão, pool rolado, escolhas distintas, rejeição de duplicatas, cancelamento e isolamento Slayer/Oni.

## v0.11.68 — 2026-09-05

- Corrigido o contrato do Sangue de Pacto: a própria Cerimônia de Vínculo oferece 90% do `pdv_slayer_atual`, soma o custo em `pdv_slayer_dano_tomado` e só então grava o vínculo permanente.
- A oferta final exibe o ritual específico da arma, o PDV antes/depois e o custo; cancelamento ou alteração concorrente do PDV não grava nem cobra a Cerimônia.
- Se a escrita do vínculo falhar após a cobrança, o módulo tenta estornar imediatamente o Sangue de Pacto; falha de persistência do dano impede a gravação do vínculo.
- Primeiro Despertar não cobra PDV novamente. Reset administrativo do GM não causa dano nem devolve sangue; uma nova Cerimônia cobra novamente sobre o PDV atual.
- Diálogos Dual Soul receberam hierarquia visual, recipiente com gotas e preenchimento progressivo, foco visível, responsividade e redução de movimento.
- Regressão local: 1061/1061 em 170 suítes, zero falhas. Validação final em Actor real no Foundry v14 permanece como gate do operador.

## v0.11.67 — 2026-09-05

- Sangue de Pacto usa `pdv_slayer_atual` calculado pela ficha, incluindo seus bônus, e soma o custo ao `pdv_slayer_dano_tomado`, sem reconstruir PDV ou alterar hidden.
- Reset administrativo do vínculo na janela de Cerimônia concluída: exclusivo do GM, confirmação, histórico no Item e preservação de Marcas, integração, vida e uso por combate. Bloqueado durante despertar/consequências ativas.
- Gotas com formação e queda, recipiente preenchido do patamar anterior, ondulação junto à superfície e movimento limitado; contraste do título no chat corrigido.
- Regressão local: 1057/1057; prévia Chromium e reduced-motion verificadas. Validação em Actor real no Foundry v14 pendente; sem nova versão/tag/release.

## v0.11.66 — 2026-09-04

- Generalizado o Primeiro Despertar para as 17 Armas Especiais de Dupla Alma, preservando a Cerimônia permanente e usando um lado ativo apenas durante o despertar.
- Adicionada a macro canônica `Night Assassins Retirar Arma do Selamento`, com seleção da arma no Actor, confirmação do ritual e tratamento seguro de cancelamento.
- Todas as Armas Especiais passam a nascer Seladas, mantendo somente dano, propriedades, dado evolutivo e formas ou posturas básicas declaradas em suas fontes canônicas.
- O Sangue de Pacto reduz os PDV atuais para 10%, arredondado para cima e com mínimo de 1, sem ser tratado como dano inimigo.
- A duração do Primeiro Despertar permanece vinculada à Integração: Dualidade 2, Simbiose 3, Unificação 3 e Identidade 4 rodadas.
- Reformulada a apresentação da Cerimônia de Vínculo em três etapas: Teste 1 usa 1d20; Testes 2 e 3 usam 3d20; cada resultado aguarda a animação do Dice So Nice.
- Adicionado o recipiente ritual com gotas de sangue e preenchimento progressivo durante as três etapas da Cerimônia.
- Adicionadas regressões para os 17 Estados Selados, macro genérica, expiração automática e compatibilidade do adapter legado da Yamato.

## v0.11.65 — 2026-09-02

- Adicionado o Consequence Resolver genérico das Armas de Dupla Alma.
- A consequência é decidida exclusivamente por `challengerKind`; Equilíbrio Instável não é reinterpretado e nenhuma nova rolagem é realizada.
- Falha com Entidade concede Empréstimo com exatamente 1 uso, válido para a cena ou combate, sem aplicar Marca do Demônio.
- Falha com Demônio inicia Possessão; o Combat Tracker acompanha um turno completo do portador sob controle narrativo do Mestre, sem alterar ownership do Actor.
- Ao final da Possessão é aplicada exatamente `+1` Marca do Demônio, com trava idempotente de finalização.
- O evento original de Resistência permanece auditável depois que a consequência é consumida.
- Um novo Teste de Resistência fica bloqueado enquanto existir Empréstimo ou Possessão ativa.
- Adicionados painel CSB e macro canônica para resolver a consequência.

## v0.11.64 — 2026-09-02
- Adicionado o Teste genérico de Resistência ao Despertar para todas as Armas de Dupla Alma.
- O runtime do evento passa a ser persistido separadamente em `dupla_alma_despertar_runtime_json`; a Cerimônia permanece imutável.
- Em vínculos estáveis, o lado adormecido da Cerimônia é o desafiante do evento.
- Em Equilíbrio Instável, nenhum lado é persistido como dominante ou adormecido; uma Roll real de 1d2 define `challengerKind` somente naquele evento.
- O resultado do 1d2 é persistido como `challengerRoll` para auditoria.
- O portador escolhe FOR ou VIT e realiza 1d20 + atributo contra a CD registrada pela Intensidade do Vínculo.
- Somente falhas geram `pending: true`; sucessos preservam integralmente o vínculo.
- Adicionados painel CSB nativo e macro Resistir ao Despertar.
- Empréstimo, Possessão e Marcas permanecem fora deste slice e serão consumidores do evento em release posterior.

## v0.11.63 — 2026-09-02
- Adicionado o Dual Soul Core genérico para a Cerimônia de Vínculo, sem conhecimento nominal de armas ou espíritos.
- A Cerimônia passa a executar e persistir permanentemente Teste 1 (Lado Dominante), Teste 2 (Intensidade do Vínculo) e Teste 3 (Gatilho do lado adormecido).
- Migrado o `arma_testes` legado de Cérbero para o contrato canônico, preservando os textos e CDs já publicados.
- Publicada a nova fonte canônica de Weal and Woe Lanças Gêmeas de Obsidiana Umbral, elevando o catálogo para exatamente 17 Armas Especiais.
- O builder passa a publicar Weal and Woe com `NASpecialWeaponTpl00001`, pasta especial e seu ícone próprio.
- O adapter da Yamato agora consome o resultado persistido da Cerimônia e não redefine mais `arma_lado_dominante`; Equilíbrio Instável permanece a única situação em que o ritual pergunta qual lado responde.
- A duração do Primeiro Despertar da Yamato passa a ler `arma_especial_integracao`, separando Integração de Intensidade do Vínculo.
- Adicionados painel CSB nativo e macro genérica para a Cerimônia de Vínculo, sem injeção de DOM.
- Teste de Resistência ao Despertar, Empréstimo, Possessão e automação de Marcas permanecem para slices posteriores.

## v0.11.62 — 2026-09-02

- Implementado o núcleo do Primeiro Despertar da Yamato, com escolha manual entre Forseti e Yamata no Orochi.
- O Ritual Sangue na Bainha reduz o PDV atual para 10%, arredondado para cima, sem ser tratado pelo motor como dano comum.
- A Fenda do Herdeiro dura 2/3/3/4 rodadas conforme Dualidade, Simbiose, Unificação ou Identidade e retorna automaticamente ao estado Selado.
- Adicionados controles nativos do CSB exclusivos da Yamato para gerenciar o despertar e abrir suas habilidades, sem injeção de DOM.
- Testes, Integração avançada, Despertar Verdadeiro e demais técnicas continuam fora deste slice.

## v0.11.61 — 2026-09-02

- Saneado o schema das 16 Armas Especiais para impedir que componentes numéricos do Custom System Builder recebam objetos, arrays ou valores não numéricos.
- Separado definitivamente o contador numérico `arma_marcas_demonio` da tabela estruturada `arma_marcas_demonio_tabela`, preservando também sua representação JSON para o runtime.
- Adicionado um sanitizer orientado pelo schema real do template especial, aplicado durante a geração do catálogo sem alterar layout, mecânicas ou campos `estados_slayer_*`.
- Adicionadas auditorias executáveis para as fontes e para o build das Armas Especiais, cobrindo incompatibilidades de tipo e valores inválidos em `numberField`.
- Adicionadas regressões para as 16 fontes especiais, incluindo a separação contador/tabela da Yamato e a integração obrigatória do sanitizer no builder.

## v0.11.59 — 2026-09-01

- Adicionado o runtime universal de Armas Especiais com hidratação de dados canônicos pelo Compendium e fallback visual para Items vinculados a templates antigos do World.
- Implementada a primeira fatia funcional da Yamato: Veredito Entre Cortes, Oito Gargantas e Corte do Julgamento a partir do Rank B.
- Integrados bônus de Acerto, Vantagem, perfil obrigatório, bônus de dano, custo em Dano de Ferida e Sangramento ao pipeline compartilhado sem duplicar a rolagem normal.
- Separados o contador numérico de Marcas do Demônio e sua tabela canônica de bônus/consequências.
- O builder passa a serializar habilidades basais, efeitos por Rank, integração, vínculo, cerimônia, despertar e tabela de Marcas das armas especiais.
- O template especial passa a expor `HABILIDADES DA ARMA` e encaminhar o ataque pelo runtime especial.
- Shoshin, Mushin, Zanshin e Fudōshin permanecem fora desta fatia e serão implementados separadamente.

## v0.11.56 — 2026-09-01

- Publicadas no Compendium todas as 16 Armas Especiais Slayer existentes em `data/catalog-source/weapons/especiais`, além das quatro armas normais já suportadas.
- Todas as especiais são geradas com o template canônico `NASpecialWeaponTpl00001`, pasta exclusiva de Armas Especiais e perfis mecânicos preservados.
- Rebellion recebeu a representação humana completa de Pacto das Almas, Isis, Fenrir, Ritual e progressão por Rank, sem substituir seus dados estruturados.
- O builder agora inclui explicitamente as fontes especiais e normaliza seus ícones para assets locais distribuídos; Gáe Bolg, Gilgamesh, Moonfang e Woldo usam temporariamente o ícone local da Katana por não possuírem arte própria no repositório.
- Adicionadas regressões para garantir 4 armas normais, 16 especiais, template/pasta corretos, perfis válidos, progressão D–SS e existência física dos 20 ícones publicados.
- Armas Especiais passam a estar disponíveis para importação e teste; suas mecânicas avançadas específicas ainda dependem de validação em Actor real no Foundry v14.

## v0.11.55 — 2026-09-01

- Adotado integralmente o template oficial de Arma Especial Slayer v0.3.2, preservando `_id` e `uniqueId` canônicos `NASpecialWeaponTpl00001`.
- Adicionadas as áreas `arma_especial_dupla_alma`, `arma_especial_estado` e `arma_especial_regras`, além dos campos runtime-safe do novo contrato.
- Removidos do template especial o componente legado `arma_regra_completa_hint` e qualquer vestígio de `arma_especial_contexto_copy1`.
- Adicionados componentes CSS reutilizáveis e escopados em `.na-sheet` para atributos, badges duais, perfis e conteúdo enriquecido de Armas Especiais, com fallback para clientes sem `color-mix()`.
- Atualizado o teste estrutural para validar o contrato v0.3.2 em vez do texto visível legado `DANO POR RANK`.
- Validação local: 966/966 testes, 170 suítes e zero falhas.
- O template antigo já existente no World não é substituído automaticamente; após instalar a versão, o GM deve reimportar o novo template pelo Compendium.

## v0.11.54 — 2026-09-01

- Normalizados os campos visuais das armas normais: alcance, propriedades, requisito e tipo deixam de exibir marcadores Markdown literais no CSB.
- Separados o parágrafo narrativo (`descricao`) e a habilidade (`arma_regra_completa`), evitando a repetição de propriedades, alcance, crítico e dano dentro da descrição.
- Adicionadas fontes explícitas para Katana, Double Blade, Cutelos Gêmeos e Manoplas/Soqueiras, com sincronizador restrito aos campos visuais e sem alterar perfis ou mecânicas avançadas.
- Corrigida a Macro DANO para encaminhar apenas Actor/UUID e `builder: true`, garantindo a abertura do Attack Builder sem absorver o restante do `scope` do CSB.
- O sincronizador de macros agora atualiza documentos antigos pelo ID canônico mesmo quando perderam as flags de origem.
- Adicionada a macro administrativa GM **Diagnosticar Armas Duplicadas**, que apenas lista Documents repetidos e exige confirmação individual antes de excluir qualquer Item.
- Reparo de armas protegido por regressão de idempotência: dez execuções preservam a mesma quantidade de Items.
- Armas Especiais, críticos, perfis Nitoryu/Morote e regras avançadas permaneceram inalterados.
- Validação local: 966/966 testes, 170 suítes e zero falhas.

## v0.11.53 — 2026-09-01

- Corrigido o fluxo compartilhado de armas normais nas fichas Slayer e NPC: Acerto usa o crítico efetivo do perfil e encaminha a decisão ao follow-up de Dano.
- A confirmação de Acerto agora informa arma, perfil, resultado natural, limiar crítico e se o golpe entrou na faixa crítica.
- O botão DANO passa somente `actorUuid` e `builder: true`, garantindo a abertura do Attack Builder sem interpretar o escopo completo do CSB como dano explícito.
- O reconhecimento e a sincronização de armas deixam de depender exclusivamente do ID estático do template; Items com IDs remapeados pelo CSB podem ser reconhecidos e reidratados pelo catálogo canônico.
- Corrigidos os reparadores manuais de Armas e Respirações, incluindo preservação do template runtime remapeado.
- Corrigidos abertura e exportação do Journal de diagnóstico no Foundry v14 sem depender de `foundry.utils.deepEqual` ou de uma única localização de `saveDataToFile`.
- Atualizado o README com apresentação, requisitos, badges, instalação, estado das fichas, validações pendentes, compêndios e troubleshooting.
- Armas Especiais permanecem fora do escopo desta versão.
- Validação local: 961/961 testes, 169 suítes e zero falhas; validação das armas normais em Actors reais Slayer/NPC permanece como gate no Foundry v14.

## v0.11.52 — 2026-09-01

- Adotado o template oficial de arma Slayer v0.3.1 runtime-safe, preservando o layout aprovado e o contrato `NAWeaponTpl00001`.
- Adicionado painel invisível `arma_runtime_data` para o CSB preservar perfis de ataque, dano, tipos, mecânicas, fórmulas por rank e munição dos Items.
- Removido o histórico de edição destrutivo do export, evitando que reloads eliminem propriedades mecânicas.
- Tornado idempotente o importador do template oficial, sem duplicar `return ''` nas chamadas CSB.
- Validado o catálogo gerado: a Katana mantém dois perfis de ataque tanto em array quanto em JSON.
- Validação local: 954/954 testes, 168 suítes e zero falhas. O clique em `ROLAR ATAQUE DA ARMA` com Item novo do Compendium permanece como gate no Foundry v14.

## v0.11.51 — 2026-09-01

- Adotados integralmente os exports oficiais mais recentes das fichas Slayer, Oni, NPC e Oni Minion fornecidos pelo operador.
- Sincronizado o pacote de importação manual do Slayer com o mesmo export oficial distribuído no Compendium.
- Corrigida a fórmula de PDR atual do NPC para `(base + recuperado) - gasto`, sem alterar as demais fórmulas do export.
- Corrigidas as keys internas de Bloqueio, Esquiva e Dano do Oni Minion para chamarem as macros correspondentes.
- Dano puramente fixo, sem qualquer dado rolável, protegido por teste de regressão; o runtime de dano não precisou ser alterado.
- Mecânicas de itens, armas e respirações permaneceram fora do escopo desta versão.
- Validação local: 953/953 testes, 168 suítes e zero falhas.

## v0.11.50 — 2026-09-01

- **Rollback corretivo integral:** runtime, fórmulas, templates, CSS, catálogos executáveis, testes e pipeline restaurados exatamente à baseline funcional `v0.11.47` (`f3884ee`).
- Removidas da distribuição todas as alterações não autorizadas das versões `v0.11.48` e `v0.11.49`, incluindo consumíveis HonMoon, alterações de chamadas gerais, inventário adicional na ficha Slayer, Aparar dos Cutelos e skin nova de armas.
- A tag `v0.11.49` permanece somente como histórico; ela foi criada antes do rollback completo e não deve ser usada.
- Fontes brutas locais de armas e especializações não participam do `module.zip` e não alteram o runtime.
- Validação local: 950/950 testes, 167 suítes, zero falhas; comparação estrutural confirma identidade com `v0.11.47` fora de versão/changelog.

## v0.11.47 — 2026-08-30

- Adicionado gerenciador GM com ações para registrar erro, abrir o Journal e exportar todas as páginas em Markdown ou JSON.
- Exportação usa `foundry.utils.saveDataToFile`, inclui páginas anteriores e aguarda a fila de gravação antes do download.
- Macro `Night Assassins Diagnóstico de Erros` passa a abrir o novo gerenciador.
- Adotado o novo export oficial da ficha Slayer, com abas e cards atualizados de Origem, Classe e Habilidades Especiais.
- Preservados os 48 campos hidden, o dropdown de Acerto, a escolha do nível 14 e as integrações de Marca, PDV/PDR e containers de Items.
- Revalidado o template oficial de armas normais e regenerados Katana, Double Blade, Manoplas/Soqueiras e Cutelos Gêmeos.
- Fontes de catálogo reorganizadas por Slayer/Oni, incluindo Origens, Classes, Habilidades Especiais e Respirações.
- Corrigido o rótulo do Compendium de templates e mantido Dice So Nice como dependência obrigatória.

## 0.11.45 - 2026-08-30

- Slayer N14 Hashira de Elite: corrigido o gatilho da escolha ao alcançar o nível 14.
- Adicionado DialogV2 comparando os valores atuais e finais antes da escolha permanente.
- Opção PDV aplica `VIT × 3` ao total final de PDV.
- Opção PDR aplica `FDV × 2` ao total final de PDR.
- Escolha persistida em `nvl_14_bonus_choice`.
- Corrigida a definição de `pdv_slayer_total_conta` nos hidden do template Slayer.
- Atualizados os testes de regressão do N14.

## 0.11.44 - 2026-08-29

- **Slayer N14:** adicionada a escolha oficial entre `PDV + VIT x3` e `PDR + FDV x2`, aplicada diretamente aos totais ocultos sem alterar os cálculos-base.
- **Mestre de Batalha:** Corpo de Guerra passa a rolar `2d6` uma única vez no nível 11, publicar a rolagem no chat/Dice So Nice e persistir o bônus no PDV máximo; Ataque Dilacerador mantém corretamente o bônus de +4 nos ranks A, S e SS.
- **Usuário de Veneno:** implementados ranks C a SS, incluindo duração, renovação, múltiplas instâncias, ataque adicional, Corta-Cura e Ferida Tóxica, com estado persistido por alvo.
- **Segurança do fluxo:** veneno só é aplicado após acerto e dano válido contra o alvo; Técnicas de Respiração, dano automático e fontes incompatíveis ficam fora do gatilho de ataque básico.
- **Validação local:** 939/939 testes, 166 suítes, zero falhas; validação runtime com Actors reais no Foundry v14 permanece obrigatória.

## 0.11.43 - 2026-08-29

- **Rollback corretivo:** removidas integralmente as mudanças funcionais da `v0.11.42`, que regrediram o template Slayer e alteraram hooks críticos de Acerto, Dano e Status sem validação runtime.
- **Baseline restaurada:** código, template Slayer e testes retornam ao conteúdo funcional da `v0.11.41` (`38cfa15`).
- **Desempenho:** preservado o hotfix P0 da `v0.11.41`, incluindo remoção das varreduras mundiais no boot.
- **Macros:** sincronização automática permanece ativa.
- **Histórico:** a tag e a release `v0.11.42` permanecem disponíveis apenas como registro; nenhuma publicação anterior foi apagada.

## 0.11.41 - 2026-08-29

- **Hotfix de desempenho P0:** removidas do `ready` as varreduras e escritas automáticas sobre todos os Actors Oni, armas Slayer e respirações; essas manutenções permanecem disponíveis manualmente na API do módulo.
- **Progressão Oni:** criação e mudança real de nível continuam automáticas; o catch-up mundial deixa de rodar na abertura e passa a ser comando explícito do GM.
- **Macros:** sincronização automática preservada, limitada ao pequeno Compendium de macros e sem regravar Actors ou Items do mundo.
- **Journal diagnóstico:** objetos estruturados do CSB deixam de ser serializados e atribuídos falsamente ao módulo; ownership só é atualizado quando realmente mudou.
- **Status:** ciclos sem mudança deixam de escrever novamente no Actor.
- **Dano e Dice So Nice:** somente parcelas que realmente contêm dados são enviadas à API 3D; dano fixo não inventa dado, enquanto o dado separado da Marca continua identificável.
- **Validação local:** 926/926 testes, 166 suítes, zero falhas; o RTT precisa ser confirmado no mundo Foundry v14 após atualizar o pacote.

## 0.11.40 - 2026-08-29

- **Template Slayer oficial:** export atualizado adotado integralmente, removendo somente o botão provisório de atributos e preservando o dropdown `acerto_label`.
- **Atributos N1:** contador do Discord ligado por listener seguro, resultados usados ficam marcados e Cancelar encerra sem warning ou `selected.map` inválido.
- **Marca do Caçador:** resultados mecânicos aguardam a mensagem e, quando disponível, a animação do Dice So Nice antes de continuar o fluxo.
- **Armas normais:** Katana, Double Blade, Manoplas / Soqueiras e Cutelos Gêmeos entram no Compêndio; dano e tipos deixam de chegar ao CSB como objetos.
- **Cutelos Gêmeos:** dano oficial e metadados declarativos de aparo registrados; integração runtime da Reação continua pendente de teste no Foundry.
- **Fontes oficiais:** adotadores passam a consumir diretamente os exports migrados para `wiki/projects/MACRO-NA-FOUNDRY`.
- **Sistema visual futuro:** contratos de Respirações, Kekkijutsu e armas documentados como TODO; CSS completo ainda não implementado.
- **Validação local:** 922/922 testes, 166 suítes, zero falhas; validação runtime será feita pelo operador por atualização do pacote GitHub.

## 0.11.39 - 2026-08-29

- **Slayer N1:** campos de snapshot com valor padrão `0` deixam de ser classificados como atributos já distribuídos; selecionar `nvl_1` volta a abrir o fluxo automático.
- **Vida e Morte:** reconciliação bloqueada até a Slayer possuir nível 1, sete snapshots N1 positivos e PDV total positivo.
- **Escopo:** nenhuma fórmula PDV/PDR e nenhum layout de Actor foram alterados; Oni permanece intacta.
- **Validação:** 920/920 testes, 166 suítes, zero falhas.

## 0.11.38 - 2026-08-28

- **Templates oficiais:** Oni e Slayer restaurados a partir dos exports integrais do operador; na Slayer foi removido somente o botão provisório de atributos.
- **Slayer distribuída:** template do módulo, import CSB e Actor do Compendium sincronizados e protegidos por equivalência estrutural.
- **Vida e Morte:** toggle mundial dedicado, filtro por mudanças relevantes e bloqueio de reconciliação enquanto o PDV Slayer estiver incompleto ou inválido.
- **Atributos:** cancelamento silencioso corrigido; entrada do Discord ganhou contador; distribuição mostra o pool e marca resultados utilizados.
- **Ações Oni:** persistência e gerenciamento separados das chaves Slayer.
- **Diagnóstico:** Journal privado do GM recebe somente erros atribuíveis ao módulo, inclusive relay filtrado dos jogadores.
- **Limpeza:** removidos reset legado, migrador/reorganizador Slayer antigos e utilitários PDV que contradiziam as fórmulas oficiais.
- **Validação local:** 918/918 testes; gate visual e runtime Foundry v14 ainda necessário.

## 0.11.36 - 2026-08-28

- **CI v0.11.35:** corrigido o download do manifesto, o acesso opcional ao Dice So Nice e o contrato do macro de reset Slayer.
- **PDV/PDK Oni:** auditoria N1-N20 confirmou as cadeias e o N8 (`pdv_oni_nvl7` + `vit_oni_nvl8`); dez snapshots de VIT ausentes foram materializados como aliases derivados dos últimos níveis oficiais, sem alterar a matemática.
- **Reset seguro:** Slayer e Oni agora resetam somente keys temporárias existentes, economia de ações e fôlego Slayer, com DialogV2, permissão OWNER/GM e um único `actor.update()`.
- **Paridade:** templates, pacote global CSB e compêndios reconstruídos. Validação manual no Foundry v14 permanece pendente.
- **Rolagens PDV Oni:** ganhos automáticos N2–N12 agora publicam a Roll no chat, acionando o Dice So Nice; o catch-up também deixa de preencher o ledger silenciosamente.
- **Cores da ficha Oni:** corrigida a precedência que tornava PDV, PDK e os sete atributos brancos; o template agora usa papéis semânticos próprios para PDV/PDK.
- **Validação final:** 918/918 testes aprovados em 174 suítes.

## 0.11.35 - 2026-08-26

- **RESETAR FICHA:** botão adicionado às abas CONFIGURAÇÕES dos templates Slayer e Oni. Reseta estado temporário de combate (dano, cura, extra, gasto PDR/PDK, fôlego) preservando nível, atributos, progressão, origem, especialização e inventário.
- **Oni PDV Dice So Nice:** rolagem de PDV do Oni agora exibe dados 3D quando disponível (manual: mostra, catch-up automático: não mostra para evitar spam).
- **Logs padronizados:** todos os logs do motor Oni PDV agora usam `console.warn` com prefixo `[NA-ONI-PDV]`.
- **Painel Oni oculto:** `progressao_oni_recursos_panel` removido da UI (visibilityFormula: "false").
- **Correções PDV VIT:** 10 referências incorretas corrigidas no template Oni (cada `pdv_oni_nvlN` agora usa `vit_oni_nvlN` correto).
- **Ferramentas de auditoria:** `audit-pdv-vit.cjs`, `fix-pdv-vit.cjs`, `check-pdv-chain.cjs` adicionadas.
- **Testes:** 17 testes de reset (16/16 pass), 38 testes de regressão PDV (38/38 pass).

## 0.11.24 - 2026-08-26

- **Oni PDV/PDK simplificado:** fórmulas de total PDV/PDK substituídas por `switchCase(nvl_pj,...)` que lê diretamente `pdv_oni_nvl{N}` e `pdk_oni_nvl{N}`, eliminando a cadeia condicional gigante.
- **Migração idempotente:** `migrate-oni-template.mjs` agora filtra keys duplicadas e garante que campos legados não são recriados sobrepostos.
- **Renomeação:** `progressao_oni_titulo_panel` → `progressao_oni_campos_titulo` (consistência de nomenclatura).
- **Testes adicionados:** validação de que todas as 20 keys de nível aparecem nas fórmulas `switchCase`, e detecção de keys duplicadas em componentes e hidden.
- **Slayer intacto:** nvl7 permanece em `SNAPSHOT_LEVELS` para Slayer; mudanças são exclusivas do namespace Oni.
- Validação: `node --test` **873/873** testes aprovados, 153 suítes, zero falhas.

## 0.11.16 - 2026-08-26

- **Templates revisados:** slayer-template, oni-template, oni-minion-template e npc-template atualizados com chaves e estruturas corrigidas.
- **CSB import:** csb-import-slayer-template.json sincronizado com template final do Slayer.
- **Testes:** oni-template.test e slayer-template.test adicionados com cobertura de keys e estrutura.
- **Migração:** ferramentas migrate-oni-template e migrate-slayer-template para reconstrução de templates legados.
- **Documentação:** ONI-MODELO-PDV-PDK-ATRIBUTOS.md (auditoria de fórmulas PDV/PDK).

## 0.11.15 - 2026-08-26

- **Snapshot de atributos Oni:** níveis `1, 3, 4, 6, 8, 11, 12, 13, 16`. Keys `{attr}_nvl{N}` (total do nível). Nível 12 = +1 em dois; 13 = Corpo Demoníaco (VIT/FOR/DEX); 16 = +2 FDV automático.
- **Macro `na-attribute-level-snapshot`** passa a chamar `api.runAttributeSnapshot` (Slayer e Oni). Sem duplicar DialogV2 na macro.
- **Trigger Oni:** além do ledger PDV 2–12, sobe de nível dispara o snapshot se as keys `{attr}_nvl{N}` ainda estiverem vazias.
- Contrato de keys PDV/PDK/atributos em `docs/ONI-KEYS-PROGRESSAO.md` table de PDK por nível para montar na ficha (`pdk_oni_ganho_nvl2`…`nvl20`).
- Validação: suíte do módulo (`node --test`).

## Não publicado - 2026-08-25

- **NPC e Oni Minion substituídos pelo layout real do operador (fonte da verdade nova):** `src/templates/actors/npc-template.json` e `src/templates/actors/oni-minion-template.json` passam a ser cópias do que o operador montou e exportou do Foundry, preservando o layout exatamente como está. Correções aplicadas por cima, sem reorganizar nada: (1) `name` do NPC normalizado para `npc_template` (era `npc_template_atual`, resíduo do export); (2) `"tabs": []` adicionado ao `system` do Oni Minion para paridade estrutural com os demais templates CSB do projeto; (3) 4 keys do NPC renomeadas (`pdv_npc_extra`→`npc_pdv_extra`, `pdr_npc_extra`→`npc_pdr_extra`, `pdv_npc_atual_titulo`→`npc_pdv_atual_titulo`, `pdr_npc_atual_valor_display`→`npc_pdr_atual_valor_display`) e 2 do Oni Minion (`pdv_oni_minion_extra`→`oni_minion_pdv_extra`, `pdk_oni_minion_extra`→`oni_minion_pdk_extra`) para eliminar o resíduo "slayer"/nomenclatura invertida copiado-e-colado; (4) bug real de fórmula corrigido nos dois: nenhuma fórmula de PDV/PDR/PDK "atual"/"total" usava `fallback()`/`max()`/`min()`, então um campo `undefined` (Actor recém-criado ou corrompido) derrubava a cadeia inteira em "ERROR" mesma classe de bug já documentada em `erros.md` para Oni/Slayer; harden aplicado seguindo o padrão de `slayer-template.json`/`oni-template.json`. No Oni Minion o bug era mais grave: a fórmula de `oni_minion_pdk_atual` lia campos de PDV (`oni_minion_pdv_curado`/`oni_minion_pdv_dano`) em vez dos campos de PDK que já existiam prontos (`oni_minion_pdk_gasto`/`oni_minion_pdk_recuperado`) corrigido para usar os campos certos. (5) `itemContainer` de Armas do NPC recebeu `templateFilter: ["NAWeaponTpl00001"]` (estava vazio); novo `itemContainer` de Formas de Respiração (`inventario_npc_formas`, `templateFilter: ["NABreathTpl00001"]`) adicionado logo depois, espelhando a estrutura real do container `skills_slayer_respiracoes` do Slayer.
- `tests/distribution.test.mjs` (teste "mantém o NPC narrativo sem recursos de combate") atualizado: as keys narrativas antigas (`npc_tom`/`npc_aparencia`/`npc_contexto`/`npc_notas_gm`) não existem no layout real do operador os blocos de texto livre equivalentes são `npc_personalidade`, `npc_personalidade_copy1` (História/Contexto) e `npc_personalidade_copy1_copy2` (Tom/Maneira de falar); nomes de key preservados como o operador montou, fora de escopo renomear.
- Validação: `node tools/build-template-sources.mjs` OK; `node --test` **864/864** (baseline mantido, zero regressão).
- Corrige a regressão estrutural da ficha Slayer posterior à `v0.11.14`: restaura `Skills` como quarta aba e impede que habilidades sejam absorvidas por `Config / Dados`.
- Move `Descanso`, `Deslocamento` e o resumo de `Fôlego` para a mesma linha da Table `perfil` do cabeçalho.
- Usa a Table administrativa existente de `Config / Dados` para Dano Tomado, Fôlego Atual e PDR Gasto; os valores calculados permanecem visíveis em Combate.
- Mantém Acerto/Bloqueio/Esquiva/Dano em uma Table 1x4, separa Status/Resistências e coloca Arma/acúmulos condicionais na mesma linha.
- Corrige a ordem do migrador que recolocava Deslocamento em Combate depois de organizar as abas.
- Validação local: migrador idempotente e **864/864** testes aprovados, 151 suítes, zero falhas. Gate real no Foundry v14 ainda pendente.

## 0.11.14 - 2026-08-25

- **Bônus derivados do Slayer centralizados**: Habilidades Especiais, Metal/Cor e contribuições temporárias agora passam por um único resolvedor consumido por Acerto, Bloqueio, Esquiva, Percepção e Dano. Dano fixo e dano tipado permanecem em parcelas distintas; Config/Dados ganhou resumo compacto e auditoria detalhada exclusiva do GM.
- **Template de Item de arma reorganizado (só UI, zero mudança de lógica)**: `src/templates/items/slayer-weapon-template.json` perde o painel "PERFIS DE ATAQUE" (`arma_perfis_resumo`, `arma_atributos_resumo`, `arma_tipos_dano_resumo`) os três campos eram editáveis na ficha do Item mas qualquer edição manual era sempre sobrescrita por `tools/build-weapon-sources.mjs`/`scripts/weapon-migration.mjs` no próximo build/repair; os valores continuam sendo gerados normalmente e alimentando a coluna "Dano / Perfil" da tabela de inventário do Actor (`src/templates/actors/slayer-template.json`, intocado).
- **UI fantasma de Rank removida da arma especial**: `src/templates/items/special-slayer-weapon-template.json` perde os 6 campos soltos `arma_rank_d_formula`...`arma_rank_ss_formula` nunca eram lidos por `extractWeaponRankFormulas()` (`scripts/weapon-service.mjs`), que só parseia markdown (`# DANO POR RANK` / `## Rank X`) de dentro de `arma_regra_completa`. No lugar, um label estático orienta o formato real.
- **Paineis de estado interno documentados**: `arma_runtime_data` (normal) e `arma_especial_runtime` (especial), ambos `visibilityFormula:"false"`, ganham `title` explicando que são estado de máquina mantido só por `ensureWeaponUsageMode()` nenhum campo interno foi alterado.
- Campos legados `arma_dano_atributo`/`arma_tipos_dano` (sem sufixo `_json`) preservados intactos fallback de `weaponProfilesFromProps()` usado por outras armas do catálogo fora do escopo desta rodada.
- `tests/item-catalogs.test.mjs` ajustado para refletir a remoção intencional (nenhuma asserção de campo foi enfraquecida, só redirecionada para onde o dado realmente vive: os Items publicados, não a UI do template).
- **Ficha Slayer consolidada**: navegação reduzida às três áreas confirmadas Perícias, Combate e Config/Dados. Descanso, deslocamento, recursos, testes, ações, armas, Formas e acúmulos ficam em Combate; habilidades e dados administrativos ficam em Config/Dados.
- **Tables CSB válidas**: matrizes de Perícias e Acerto/Bloqueio/Esquiva/Dano usam linhas e colunas reais, evitando `contents` plano incompatível com o parser do Custom System Builder.
- **Cores semânticas das Perícias**: cada botão usa a cor do atributo realmente rolado, em vez de herdar DEX/ciano para todos.
- **Migrador Slayer idempotente**: a consolidação de oito para três abas preserva componentes funcionais, ícone próprio, estado das Respirações e o pacote global importável.
- Validação: `node --test` com **862/862** testes aprovados, 151 suítes e zero falhas.

## 0.11.13 - 2026-08-24

- **Contrato oficial de armas separado das armas especiais de campanha**: o template `NA Arma - Slayer` deixa de conter progressão por Rank; o novo template `NA Arma Especial - Slayer` preserva a estrutura necessária para conteúdo especial futuro sem contaminar as armas normais.
- **Compêndio oficial reduzido ao escopo validado**: somente Katana, Double Blade e Manoplas / Soqueiras são publicadas nesta versão. As demais armas permanecem apenas na fonte de conhecimento até receberem mecânica própria.
- **Modo de uso persistente por Item sincronizado**: armas com mais de um perfil perguntam ao portador como serão usadas e salvam a escolha no Item embutido do Actor.
- **Katana corrigida**: Nitoryu realiza dois ataques sequenciais de dano fixo 5, com segundo acerto sem atributo e penalidade -2; Morote realiza um ataque de dano fixo 7. Nenhum dos modos soma atributo ao dano.
- **Double Blade corrigida**: Ryōtō realiza dois ataques de dano fixo 5; o segundo acerto ignora FOR/DEX sem reduzir o dano da arma.
- **Manoplas / Soqueiras corrigidas**: dano normal `3 + floor(max(DEX, FOR) / 2)`; Nitoryu usa dano fixo 3 no segundo golpe; Ryōtō repete o dano normal. Cada crítico concede cumulativamente +1 de Acerto e um soco extra de `1 + max(DEX, FOR)`.
- **Pipeline integrada**: o botão do Item inicia Acerto com os atributos e o crítico da arma; cada confirmação encaminha o índice correto do golpe para o Dano, evitando recursão entre Acerto e Dano.
- **Piso mundial de crítico**: o GM pode configurar globalmente o menor valor crítico positivo permitido na campanha; a chave persistente anterior foi mantida para compatibilidade.
- Validação isolada do commit: `node --test` com **849/849** testes aprovados; compêndio-fonte com três armas e dois templates.

## 0.11.12 - 2026-08-24

- **Ficha Slayer volta a renderizar**: três componentes `table` da aba de Combate tinham `contents` como lista plana de células em vez de lista de linhas, o que fazia o parser do CSB lançar `TypeError: row.entries is not a function` e abortar a montagem de toda a árvore de componentes a ficha exibia apenas o cabeçalho. Estrutura restaurada para linhas × células.
- **Atributos do Oni deixam de exibir "ERROR"**: campos numéricos mutáveis eram referenciados sem `fallback()` dentro de `switchCase()`; como o mathjs avalia todos os ramos, um campo ainda não preenchido contaminava o grafo inteiro de fórmulas (7 atributos, PDV, PDK e deslocamento de uma vez). Guardas aplicadas em toda a cadeia.
- **Oni Minion ganha a aba de Combate**: painéis de Recursos e Combate movidos para um `tabbedPanel` com Combate e Configurações, espelhando a ficha Oni.
- **NPC ganha PDR**: recurso completo (base, gasto, recuperado, extra, total e atual) no bloco de Recursos, seguindo o mesmo contrato do PDV do próprio NPC.
- **Tipografia e paleta por espécie de ficha**: Orbitron aplicada ao corpo das fichas; fundo vermelho vinho em Oni e Oni Minion, azul marinho escuro em Slayer e NPC.
- **Texto branco no lugar do cinza**: os labels usavam a cor "muted"; agora usam branco.
- **CSS deixa de vazar para fora do módulo**: dois blocos usavam `.custom-system-actor` sem escopo, atingindo qualquer ficha CSB do mundo. Todo o stylesheet passa a ser escopado por `.na-sheet`, e os estilos ficam restritos a `.window-content` (o corpo da ficha), sem pintar o cabeçalho da janela do Foundry.
- **Todas as quatro fichas recebem a classe de tema**: antes só Slayer e Oni eram detectados, deixando NPC e Oni Minion sem estilo algum; a detecção passa a usar `actorKind()`, cobrindo as quatro espécies.
- **68 labels legados limpos**: rótulos que embutiam `<style>@import ...</style>` inline (padrão `custom-orbitron-wrapper`) causa do texto minúsculo e desalinhado convertidos para classes semânticas, preservando as cores por atributo.
- **Nomenclatura das Respirações**: Chamas, Pedra, Metal e Névoa passam a exibir romaji + português (`Honoo no Kokyu (Chamas)`, `Iwa no Kokyu (Pedra)`, `Kinzoku no Kokyu (Metal)`, `Kasumi no Kokyu (Névoa)`), usando o romaji canônico do catálogo. Corrigidos também "Respiração da Amor" → "do Amor" e o espaço sobrando em "Respiração do Sangue".
- Validação: `node --test` com **844/844** testes aprovados.

## 0.11.11 - 2026-08-24

- **Revert de v0.11.8/v0.11.9/v0.11.10**: o tema mínimo (`na-sheet-theme.css`) e as mudanças de estrutura de fichas dessas versões quebraram a renderização real no Foundry cores sumidas, fontes minúsculas, abas desorganizadas (Respiração dentro de Skills, Descanso/Deslocamento fora do lugar), Arma voltando para o container errado do inventário. Os testes automatizados dessas versões nunca cobriam essa classe de regressão visual. Restaura a estrutura de templates e o CSS (`na-csb-automation.css`) da v0.11.7, última baseline confirmada funcional.
- **Corrige o ícone de token do Slayer**: `prototypeToken.texture.src` apontava para o ícone do Oni desde a v0.11.6, em vez do próprio ícone do Slayer.
- **Corrige o ícone de token ausente do Oni Minion**: `prototypeToken` não definia `texture.src` nenhum, podendo cair no ícone genérico do sistema em vez do ícone customizado do módulo.
- Validação: `node --test` com **844/844** testes aprovados.

## 0.11.7 - 2026-08-24

- **Chamas e Pedra por arma sincronizada**: Esquentar (Chamas) e Quebra/Sangramento/Reflexão (Pedra) agora rastreiam estado por arma equipada em vez de globalmente no Actor; piso mundial de crítico configurável pelo GM (Iwa no Kokyū); dois ataques sequenciais da Pedra com recuperação única de PDR; Kaifuku reativável pela Marca sem bloquear a ativação.
- **Auditoria completa das Respirações publicadas (Chamas, Pedra, Névoa, Metal, Neve, Vento)** contra a fonte oficial, técnica por técnica:
  - Névoa: 5 decisões fechadas empate na Expansão de Névoa nega o dano (defesa vence em empate); o Colapso da 6ª Forma não consome os 3 Padrões (Ciclone/Estigma/Reflexão), só os lê; o bônus de Acerto da Neblina passa a valer só contra o inimigo que testou SAB e falhou (antes era global); os 3 Padrões resetam ao fim do combate.
  - Metal: corrigido o contra-ataque do Duro como Aço nível 4, que nunca disparava; corrigida a Vantagem do nível 2, que ficava ativa indefinidamente em vez de valer só para o próximo ataque inimigo.
  - Neve: corrigido o bônus "+2 em quaisquer testes contra CD" do Coração de Gelo nível 4, que nunca era aplicado fora de Bloqueio/Esquiva.
  - Vento: corrigida a passiva do 2º Estilo (Garras do Vento Puro) Vantagem automática uma vez por turno a partir do Nível 3 de Respiração, que nunca havia sido implementada.
  - Chamas: auditada integralmente, nenhuma divergência encontrada.
- **Nomenclatura em japonês**: todas as Respirações publicadas usam o nome romaji como identificador primário da técnica (nas mensagens de chat, diálogos e catálogo), com o nome em português como referência secundária.
- **Somente as Respirações com motor de estado dedicado e auditadas são publicadas no Compendium** (Chamas, Metal, Neve, Névoa, Pedra, Vento). Água e as demais Respirações do catálogo de fonte deixam de ser empacotadas até receberem o mesmo tratamento.
- Validação: `node --test` com **844/844** testes aprovados.

## 0.11.6 - 2026-08-24

- Corrige a ficha Oni para manter apenas as áreas próprias, remover Vida e Morte, Descanso, Fôlego e armas Slayer, e restaurar o ledger operacional completo de PDV/PDK na aba Combate.
- Restaura as cores de recurso da ficha Oni: PDV em vermelho e PDK em roxo; o Oni Minion passa a usar o mesmo padrão visual de PDK.
- Reorganiza a ficha Slayer: Descanso e o único indicador de deslocamento ficam em Perfil/Bio; Status e Resistências permanecem em Combate; as abas Perfil/Bio, Interlúdios e Notas/Diário preservam suas responsabilidades.
- Corrige o armazenamento técnico das Respirações de Metal e Neve, a estrutura aninhada inválida dos painéis e os botões sem ícones legados de dado.
- Remove o fundo branco das fórmulas nos diálogos de teste e mantém contraste adequado ao tema escuro.
- Atualiza os templates importáveis e os testes estruturais de Oni e Slayer.

## 0.11.5 - 2026-08-24

- **Ficha Oni consolidada de 6 para 2 abas** (Combate; Configurações/Dados): Kekkijutsu movido para o itemContainer de Combate (uso já funcional via `useKekkijutsuItem`); Especialização, Origem/Progressão e Inventário/Notas consolidados dentro de Configurações. Todas as keys funcionais preservadas (ledger de PDV por nível, trio "antes da Queda" da Origem Exterminador Corrompido).
- **Cura cross-actor**: novo `heal-relay.mjs` espelhando o `damage-relay.mjs` existente resolve o campo `*_curado` correto por tipo de ator (Slayer/Oni/Oni Minion/NPC), aplica direto se dono/GM ou pede aprovação via o mesmo canal de socket do relay de dano. O botão de Dano da ficha Slayer agora sempre abre um modal "Dano ou Cura?" antes de resolver contra o alvo; fluxos automáticos (Respirações, dano em cadeia) não são afetados.
- Corrigido falso-positivo no teste de contaminação da ficha Oni (`doesNotMatch /PDR/`) a única ocorrência de "PDR" no template é o label legítimo da Origem Exterminador Corrompido, não resíduo de Slayer.
- Corrigido `img` do template de Item de Kekkijutsu, que apontava para um ícone inexistente.
- Reorganizados os 6 dumps de referência de Respirações (`respiracao_*.json`, soltos na raiz do repo) para `data/catalog-source/respiracoes/`.
- Validação local: `node --test` com **820/820** testes aprovados.

## 0.11.0 - 2026-08-23

- **REVERT TOTAL ao estado funcional da v0.10.0** (commit 48a232e): a ficha Slayer e todo o projeto voltaram ao baseline da última versão confirmada funcional no Foundry v14, conforme decisão do operador.
- Removidos os acréscimos pós-v0.10.0: contrato de arma Phase 3, Phone Chat (scripts/CSS/macro), Kekkijutsu engine/template, Doação de Sangue, Concentração Total, Marca do Caçador como service, Respiração da Recuperação, packs LevelDB versionados, 20 suites de teste novas e tools auxiliares (276 arquivos).
- module.json com version 0.11.0 e URLs apontando para a release v0.11.0; workflow validou version=tag, rodou a suíte e publicou module.json + module.zip (run 32656102692).
- Validação local: node --test com 581/581 testes aprovados (suíte da v0.10.0); node --check scripts/main.mjs OK.
- Histórico das versões v0.10.1–v0.10.9 preservado nas tags nada foi deletado; retomadas futuras podem cherry-pickar features dessas tags.

## 0.10.0 2026-08-20

- Adiciona o catálogo canônico de **Origens Oni** (`catalogs/oni-origins.json`, 21 origens) com PDV/PDK iniciais, bônus de atributo, `fallen_slayer` (Exterminador Corrompido) e os resolvedores `scripts/oni/origin-resolver.mjs` e `scripts/oni/attribute-resolver.mjs`.
- Atualiza o template Oni com os campos ocultos de bônus de Origem (`origem_oni_bonus_*`), displays que somam os bônus e remove os campos `metal_oni_pdr_bonus` e `origem_oni_pdv_val/pdr_val`; `tools/migrate-oni-template.mjs` ganha `configureOniOriginBonuses`.
- Implementa a **regeneração e combate Oni** (`scripts/oni/regeneration-service.mjs`): regeneração ativa nos níveis 2/5/9, automática a partir do 13, bloqueadores Solar/Glicínia/Nichirin/Regeneração Suprimida, tick solar, mordida recuperando PDK e gasto ofensivo de PDK.
- Adiciona o **Oni Minion** (`catalogs/oni-minion-packages.json` + `scripts/oni/minion-builder.mjs`): 3 tipos, 6 pacotes (Bruto, Rápido, Resistente, Tóxico, Técnico, Intimidador), 4 ataques, 14 traços, 10 fraquezas, escala por cena e contagem recomendada.
- Adiciona o **runtime das Classes Slayer** (`scripts/slayer/class-runtime.mjs`): resolução de rank (4/6/8/11/12), bônus de dano de Marca do Caçador, patchers permanentes idempotentes, aparar, veneno com stacks, Kakushi amparar e resets de turno/rodada via `classEventContext`.
- Adiciona o **Kekkijutsu** (`catalogs/oni-kekkijutsus.json` + `scripts/oni/kekkijutsu-service.mjs`): 12 técnicas canônicas das Origens com normalize, validação de nível/PDK/ação, builder de ataque, patches de uso, resets de turno/cena e potenciação.
- Adiciona as **10 Especializações Oni** (`catalogs/oni-specializations.json` + `scripts/oni/specialization-resolver.mjs`): Titan, Tóxico, Mestre da Recuperação, Artista Marcial, Espadachim Profano, Nobre de Sangue, Tecelão de Sangue, Caçador Noturno, Marionetista e Soberano Demoníaco, cada uma com 20 graus e ranks D a SS.
- Adiciona o **serviço de dados do painel GM** (`scripts/oni/gm-panel-data.mjs`): classifica Slayer/Oni/Minion/NPC, extrai PDV/PDR/PDK, detecta bloqueadores de regeneração e ações lendárias.
- Validação local: `node --test` com **581/581** testes aprovados.

## 0.9.13 2026-08-20

- Remove da ficha Oni os blocos herdados do Slayer: Respiração, Marca do Caçador, Metal, Skills, Interlúdios e a aba técnica Dados.
- Reduz a navegação Oni às áreas próprias: Biografia, Perícias, Combate, Inventário, Notas/Diário e Configurações.
- Corrige os sete atributos Oni, incluindo FOR, com fórmulas tolerantes a campos temporários ausentes.
- Padroniza as fichas em `1200 × 1200`, retrato `250 × 400` e redimensionamento permitido.
- Adiciona o template separado **Oni Minion** ao Compêndio unificado, sem herdar progressão, Respiração ou regras Slayer.
- Atualiza o painel GM para exibir os recursos próprios do Minion.
- Validação local: `node --test` com **387/387** testes aprovados.

## 0.9.12 2026-08-20

- Torna as Respirações prioritárias **Chamas, Pedra, Névoa, Metal e Neve** executáveis pelo Item, com custos, ações, acerto, dano, estados persistentes, passivas e resolução por turno.
- Integra múltiplas parcelas de dano, defesa das Respirações, resistências e efeitos confirmados ao fluxo canônico de dano/acerto.
- Corrige cancelamento da sequência de Acerto, ordem das mensagens de treino e manutenção da duração de Sangramento.
- Amplia o template Slayer com os estados persistentes exigidos pelas cinco Respirações prioritárias, mantendo armas exclusivamente no Inventário.
- Atualiza o catálogo de Respirações para publicar dados mecânicos, ações, custos, danos e passivas dos Items.
- Higieniza o repositório: arquivos de contexto local, exports de referência e grafo gerado permanecem locais e fora do versionamento.
- Validação local: `node --test` com **382/382** testes aprovados.

## 0.9.11 2026-08-19

- **Design Manhwa Dark nas fichas:** skin `.na-sheet` (fundo, tabs, painéis, inputs, botões, meters, tipografia Orbitron/Rajdhani) aplicada automaticamente às fichas Night Assassins.
- Remove **~270** blocos inline/`@import` Orbitron dos templates Slayer, Oni e arma; labels usam classes semânticas (`.na-sheet-text`, `.na-sheet-role-vit|dex|for|…`, `.na-sheet-stat`).
- Hook `tagNightAssassinsSheet` em `renderActorSheet` / V2 marca o Application com `.na-sheet` quando detecta props NA.
- Validação: `node --test` 314/314.

## 0.9.10 2026-08-19

- **Hotfix crítico:** o hook `ready` crashava com `ReferenceError: registerAdvancedStatesEngine is not defined`, impedindo a ativação completa do módulo (API, engines, repair de armas/respirações e sync de macros não rodavam).
- Causa: `scripts/main.mjs` chamava `registerAdvancedStatesEngine()` sem importar a função de `scripts/slayer/advanced-states.mjs`.
- Validação: `node --check scripts/main.mjs`; `node --test` 314/314.

## 0.9.9 2026-08-19

- Adiciona o painel **Estados Avançados** na ficha Slayer (tab Skills) com o botão **GERENCIAR ESTADOS AVANÇADOS** e armazenamento de `estados_slayer_dados`/`estados_slayer_resumo` em Configurações.
- Implementa o gerenciador `openAdvancedStatesManager` (DialogV2) com as ações: **Ler Alvo**, **Foco Transparente** (inclui o teste automático de uso extra `1d20 + FDV` contra CD 13+, com falha aplicando -1 de acerto), **Ignição da Lâmina** por Sangue (1d4 PDV), Atrito (3 PDR) e Pressão (5 PDR + VIT CD 16 com 1d6 de Dano Solar interno em falha), **Apagar Lâmina**, **Estado Altruísta** e **Corte Sem Ego** (zera o PDR, soma 2 de Exaustão e encerra o estado).
- Corrige o bug latente em `scripts/slayer/advanced-states.mjs`: `MODULE_ID` agora é importado de `scripts/constants.mjs`.
- Expõe `slayer.openAdvancedStatesManager` na API do módulo e registra a macro **Night Assassins Estados Avançados** (`NAAdvStates00001`).
- Validação: `node --test` com a suíte completa aprovada (314/314).

## 0.9.8 2026-08-19

- Corrige as Formas de Respiração existentes nos Caçadores: itens legados sem `inventario_categoria` quebravam o filtro do container `skills_slayer_respiracoes` (`equalText(item.inventario_categoria, 'respiracao')`), impedindo a seção e o botão **USAR** de renderizar.
- Adiciona a migração idempotente `repairBreathingItems`, que sincroniza os itens legados com o Compendium canônico `night-assassins-respiracoes` (por `forma_id` ou nome normalizado) e roda automaticamente no GM ready, junto ao reparo de armas.
- Adiciona a macro **Night Assassins Corrigir Respirações dos Caçadores** (`NABreathRepair01`), que executa a migração sob demanda e reporta no chat.
- Cobre a migração com testes unitários: mapa canônico, patch completo, idempotência, formas sem correspondência e contabilização de Actors.
- Validação: `node --test` com a suíte completa aprovada (273/273).

## 0.9.7 2026-08-19

- Adiciona a macro **Night Assassins Corrigir Armas dos Caçadores**, que executa sob demanda a migração idempotente `repairSlayerWeaponItems` em todos os Caçadores do mundo e reporta no chat quantos itens foram atualizados.
- Cobre a migração com testes unitários: geração do patch de resumos, idempotência, itens não-armas e contabilização de Actors.
- Validação: `node --test` com a suíte completa aprovada.

## 0.9.6 2026-08-16

- Corrige a perda de perfis de ataque de armas quando o CSB serializa Arrays como JSON textual ou descarta campos não declarados no template.
- Adiciona migração idempotente para Items de armas já existentes nos Actors, reconstruindo perfil, fórmula, tipo de dano, atributos e mecânicas.
- Faz o acerto reconhecer as armas portadas e aplicar os atributos finais do Actor Slayer.
- Exibe na ficha o perfil/dano, tipo de dano, alcance e propriedades das armas.
- Adiciona botão USAR para Formas de Respiração, vinculando o Item e o Actor ao motor `useBreathForm`.
- Normaliza rótulos como `concussivo` para a chave canônica `concussao`.
- Validação: 260 testes aprovados, 0 falhas; sintaxe e diff check aprovados.
- O arquivo `06 - Guia de Arcos Longos.md` não faz parte deste release.

## 0.9.5 2026-08-16

- Corrige a leitura de perfis de armas Slayer em Items antigos ou serializados como JSON pelo CSB.
- Reconstrói o perfil Ataque Base a partir dos campos legados de dano quando `arma_perfis_ataque` não está disponível como Array.
- Alinha a listagem da ficha Slayer, o normalizador de técnicas e o montador de ataques ao mesmo contrato de perfis.
- Adiciona suporte a proficiência, atributos por propriedade, perfis Nitoryu/Ryōtō, munição e recarga no fluxo de armas.
- Validação: 257 testes aprovados, 0 falhas; 43 Items de armas reconstruídos.

## 0.9.4 2026-08-16

- Corrige vulnerabilidade de XSS (Cross-Site Scripting) no módulo de Vida e Morte dos Slayers.
- Sanitiza o nome do Actor e o motivo de morte/reviver com escape de entidades HTML antes da publicação no chat via `ChatMessage.create`.

## 0.9.3 2026-08-14

- Unifica os templates Slayer e Oni no Compêndio `Night Assassins Templates de Ficha`.
- Adiciona o template narrativo NPC com foto do Actor e informações básicas.
- Preserva os IDs internos de Slayer e Oni; UUIDs completos antigos mudam por causa do novo nome do pack.

## 0.9.2 2026-08-14

- Integra Onis ao Montador de Ataque sem reutilizar as chaves de recurso do Slayer.
- Adiciona Ataque Marcial, Garras e Mordida com progressão natural dos níveis 1–20 e atributos finais `*_display`.
- Persiste custos Oni em `pdk_oni_gasto_valor` e ações em `acoes_oni_*`.
- Mostra PDR para Slayer e PDK para Oni no diálogo de dano.
- Impede Marca, Respirações e passivas exclusivas do Slayer de vazarem para atacantes Oni.
- Rejeita alvos sem identidade Slayer/Oni em vez de tratá-los automaticamente como Oni.

### Validação

- `node --test`: 246 testes aprovados, 0 falhas.
- Testes focados do builder, dano e ações Oni: 14 aprovados, 0 falhas.

## 0.9.1 2026-08-14

- Conecta o botão geral de dano aos Items de arma e Formas de Respiração portados pelo Slayer.
- Monta parcelas independentes para arma e Respiração usando Rank, nível de Respiração e atributos finais `*_display`.
- Transporta tipo de ação, tipos de dano e custo de PDR para o diálogo de dano existente.
- Mantém o dano manual como fallback e não executa Formas passivas.
- Evita cobrar Ação de Ataque separada quando uma Forma ativa já define a ação da técnica.

### Validação

- `node --test`: 243 testes aprovados, 0 falhas.
- GitNexus: impacto final classificado como MEDIUM em quatro fluxos existentes de `rollWeaponItem`.

## 0.9.0 2026-08-14

- Introduz o contrato canônico `TechniqueDefinition` para armas, Respirações, Kekkijutsu e equipamentos.
- Adiciona contexto de combate e transações que consolidam custos e efeitos em uma escrita por Actor.
- Estrutura a progressão Slayer 1–14, as 12 Origens, as cinco Classes e o Mestre de Batalha no nível 11.
- Estrutura a progressão Oni 1–20, ranks, PDV/PDK, regeneração, ataques naturais e ações lendárias.
- Integra crítico por arma e as passivas iniciais de Pedra, Metal, Neve e Névoa aos serviços de acerto/dano.
- Corrige o fluxo de Acerto sequencial para cancelar sem criar uma rolagem adicional.
- Mantém dano em múltiplas parcelas e inclui `catalogs/` no pacote publicado.

### Validação

- `node --test`: 241 testes aprovados, 0 falhas.
- GitNexus reindexado com PDG: 8.578 nós, 19.044 relações, 86 clusters e 300 fluxos.
- Alterações centrais de acerto/dano/Respiração classificadas como CRITICAL pelo conjunto de fluxos afetados e cobertas por testes focados e regressivos.

## 0.8.4 2026-08-14

- Adiciona o gerenciador funcional de Interlúdio para Cabaças e Copo de Chá Medicinal.
- Persiste sucessos, zera sequências de Cabaça em falha e desbloqueia benefícios no terceiro sucesso.
- Integra Cabaça Pequena ao PDV máximo e Concentração Total Constante a VIT e movimento.
- Remove da aba os treinamentos e estados avançados que ainda não possuem motor completo, evitando controles decorativos.
- Atualiza o Compêndio com a macro `Night Assassins Gerenciar Interlúdio`.

### Validação

- `node --test`: 208 testes aprovados, 0 falhas.
- GitNexus reindexado com PDG: 7.552 nós, 16.951 relações, 70 clusters e 291 fluxos.

## 0.8.3 2026-08-14

- Converte Markdown dos catálogos de Respirações e armas em HTML enriquecível pelo Foundry VTT durante o build.
- Impede que a mesma arma apareça novamente em Equipamentos e Itens usando filtros exclusivos por template CSB.
- Marca formas passivas explicitamente e oculta sua aba de ativação manual; `Esquentar` permanece automática, sem custo de ação ou PDR.
- Adiciona testes de conversão, isolamento dos contêineres e publicação de passivas.

## 0.8.2 2026-08-14

- Corrige a resolução do Item de arma no CSB: a ficha passa `linkedEntity` ao motor em vez de confundir o Actor com a arma.
- Faz o botão da linha do Inventário e o botão do Item aberto usarem o mesmo `rollWeaponItem` especializado.
- Impede que um Actor recebido como `itemUuid` produza falsamente “Esta arma não possui perfil de ataque configurado”.
- Padroniza “Rolar Dano da Arma” com o wrapper Orbitron da ficha.

## 0.8.1 2026-08-14

- Implementa Vida e Morte Slayer: À Beira da Morte, Marcas, Queda Repetida, Teste de Morte, Determinação Final, cura em 0 PDV e estabilização por INT/SAB.
- Bloqueia ataques, defesas, dano, Respiração, movimento e Reação enquanto o Slayer está À Beira da Morte ou morto.
- Remove da ficha o botão incompleto de execução das Formas e o painel técnico de Respiração no Combate; permanece apenas o espaço de Items em Skills.
- Separa Status e Resistências em uma aba própria de Condições.
- Normaliza todos os Labels roláveis para o wrapper Orbitron.

## [0.8.0] - 2026-08-14

- Implementa a Respiração das Chamas como motor mecânico próprio, preservando os nove Items do Compêndio.
- Automatiza Fogo Fátuo na arma, Brasas Ardentes por alvo, patamares de Acerto/dano, dano próprio e limpeza no fim do combate.
- Integra Fogo Desconhecido, Céu em Chamas, Ondulação, Tigre Ardente, Tormenta, Cauterizar, Ignição e Rengoku com ação, PDR, Acerto, dano, cura, status e turnos.
- Encaminha Brasas e seus limiares pelo relay autorizado do GM para funcionar em fichas de Oni e Slayer sem ownership do jogador.
- Adiciona estado visível e armazenamento CSB da Respiração das Chamas à ficha Slayer.
- Corrige as ações e os níveis indisponíveis dos Items de Chamas durante a geração do Compêndio.

### Validação

- `node --test`: 194 testes aprovados, 0 falhas.
- Teste de integração cobre Brasas no Oni pelo mesmo caminho autorizado do dano.
- GitNexus identificou alto alcance nos fluxos de combate; todos os testes de acerto, dano, relay, status, armas e templates permaneceram aprovados.

## [0.7.6] - 2026-08-13

- Conecta 14 artes verticais WebP às respectivas armas especiais pelo campo `arma_imagem_vertical`.
- Usa os ícones próprios de Cérbero, Rebellion, Red Queen e Yamato no diretório e no Compêndio de Items.
- Mantém o ícone genérico apenas nas armas que ainda não possuem um ícone próprio.
- Substitui as artes PNG anteriores pelas versões WebP organizadas em `assets/weapons/vertical/`.

### Validação

- Catálogo reconstruído com 43 Items de armas Slayer.
- Caminhos locais validados para 14 artes verticais e quatro ícones.
- `node --test`: 181 testes aprovados, 0 falhas.

## [0.7.5] - 2026-08-13

- Move as cinco fontes JSON de template/importação da raiz para `src/imports/` e `src/templates/`.
- Renomeia os exports do Foundry para nomes estáveis e legíveis, preservando os IDs internos dos documentos.
- Atualiza builders, migrações e testes para os novos caminhos.
- Adiciona `arma_imagem_vertical` ao Item de arma e cria `assets/weapons/vertical/` para artes 9:16.
- Mantém `src/` fora do `module.zip` e inclui `assets/weapons/` no pacote distribuído.

### Validação

- Builders: 2 templates de Actor, 43 armas e 300 Formas de Respiração preparados.
- `node --test`: 180 testes aprovados, 0 falhas.

## [0.7.4] - 2026-08-13

- Substitui o template de Respiração reutilizado indevidamente por um `_equippableItemTemplate` exclusivo de armas Slayer.
- Preenche no Item nome, tipo, crítico, alcance, propriedades, requisito, perfis, atributos, tipos de dano e fórmulas evolutivas D–SS.
- Adiciona `rollWeaponItem`, que identifica o Actor portador e calcula o dano com `for_display`, `dex_display`, `fdv_display` e o Rank atual.
- Corrige `FOR ou DEX` para usar o maior valor aplicável sem descartar atributos adicionais como FDV.

### Validação

- `node --test`: 180 testes aprovados, 0 falhas.
- Foundry CLI 3.0.4: template e 43 Items empacotados com sucesso.

## [0.7.3] - 2026-08-13

- Aplica os onze ícones locais disponíveis às 87 Formas correspondentes no Compêndio de Respirações.
- Expande o Compêndio de armas de 26 básicas para 43 Items, incluindo as 17 armas especiais descritas na base de regras.
- Preserva nas armas especiais entidade, demônio, despertar, dano por Rank, técnicas e texto mecânico integral.
- Adiciona perfis de ataque selecionáveis e cálculo explícito de metade de atributo, corrigindo armas com distância, forma ou empunhadura variável.
- Corrige o botão de arma da ficha Slayer para passar arrays sem aninhamento acidental.

### Validação

- `node --test`: 172 testes aprovados, 0 falhas.

## [0.7.2] - 2026-08-13

- Corrige o teste do catálogo de armas para executar seu próprio builder em ambientes limpos, removendo a dependência acidental de resíduos locais em `build/`.

## [0.7.1] - 2026-08-13

- Torna a geração dos Compêndios de Respirações e Armas reproduzível no GitHub Actions por meio de catálogos mecânicos compilados, sem distribuir os documentos editoriais da base de conhecimento.
- Corrige o release que dependia incorretamente da pasta irmã local `MACRO-NA-FOUNDRY`.

## [0.7.0] - 2026-08-13

- O Compêndio de Respirações agora possui 44 pastas, 300 técnicas extraídas das 36 fontes oficiais disponíveis e preserva as 11 Formas mecânicas da Água.
- Técnicas fora da Água podem consumir ação/PDR e rolar a fórmula catalogada pelo lançador universal.
- Adicionado o Compêndio `Night Assassin's Armas dos Caçadores` com 26 armas oficiais como Items CSB roláveis.
- Oito Respirações sem arquivo individual no vault são distribuídas como pastas vazias, sem inventar regras.

## [Unreleased]

## [0.6.2] - 2026-08-13

- Recria `module.zip` do zero em cada release para impedir resíduos de pacotes antigos.
- Substitui a distribuição inválida `v0.6.1`, cujo ZIP remoto não continha `module.json` nem todos os scripts atuais.

### Validação

- O pacote só é publicado se `module.json` for a primeira entrada do ZIP.

## [0.6.1] - 2026-08-13

- Corrige VIT e FOR da ficha ONI removendo dependências de bônus exclusivos do Slayer das sete fórmulas finais.
- Introduz identificação canônica de Actor com precedência ONI, mesmo em fichas antigas que ainda carreguem keys Slayer herdadas.
- Corrige o despacho de dano para atualizar `pdv_oni_dano_tomado` e `pdv_oni_dano_ferida` no alvo correto.
- Faz o Controle GM classificar corretamente todos os combatentes e habilita minimizar/restaurar sem fechar o painel.
- Moderniza as mensagens das Formas de Respiração para `core.messageMode` no Foundry v14.

### Validação

- `node --test`: 166 testes aprovados, 0 falhas.
- Templates Slayer/ONI e os 12 documentos da Respiração da Água regenerados.

## [0.6.0] - 2026-08-12

- Reestrutura a fundação da ficha ONI com níveis 0–20, ranks, origens ONI e progressão cumulativa de PDV/PDK.
- Salva separadamente os ganhos rolados de PDV dos níveis 2–12 para impedir novas rolagens ao renderizar a ficha.
- Corrige as barras de recursos do Slayer e do ONI para consumirem Hidden Attributes estritamente numéricos, sem Labels Orbitron/HTML.
- Separa máximo e atual de PDV/PDR/PDK, com limites inferiores e superiores para dano, Ferida, cura, extras e gasto.
- Regenera o template Slayer de forma idempotente, preservando nove abas, Inventário, Skills, Respiração, movimento e Fôlego.
- Corrige múltiplas parcelas no dano, usa `core.messageMode` no Foundry v14 e informa quando o dano foi aplicado ao alvo.
- Faz o nível de Respiração aceitar somente 1–4, evitando que o nível do personagem seja usado por engano.

### Validação

- `node --test`: 161 testes aprovados, 0 falhas.
- Templates de Actor e pacote global CSB regenerados.

## [0.5.20] - 2026-08-08

- Liga os botões de usar Forma de Respiração à macro `NARespFormUse001` (lançador universal) pelo UUID estável do Compendium, substituindo a chamada direta à API nos quatro pontos: template do item (aba "Usar"), container de Respirações do template Slayer, pacote de importação CSB e o migrador que gera esses botões.
- O botão do item vazio do Actor captura `itemUuid: linkedEntity.uuid` + `actorUuid: entity.uuid`; o botão da ficha do Item captura `itemUuid: entity.uuid` + `actorUuid: entity.parent?.uuid`, preservando a resolução defensiva da macro.

### Validação

- `node --test`: 157 testes aprovados, 0 falhas.

## [0.5.19] - 2026-08-08

- Adiciona tipo de dano às Formas de Respiração: as Formas da Água passam a carregar `cortante` (padrão) por `tipo_dano_base` e `nvlN_tipos_dano` em cada item, resolvendo a resistência cega que mantinha o dano da Respiração como "Sem tipo".
- O motor agora persiste `types` no `pendingDamage` de toda Forma que rola dano (1ª, 2ª, 3ª, 5ª, 6ª, 8ª e 10ª), via `resolveWaterDamageTypes` no catálogo, com ajuste individual por nível quando necessário.
- O serviço de dano passa a propagar o tipo da Respiração para o relé de dano e o diálogo de autorização do GM, em vez de `types: []`.
- Adiciona macro canônica `na-resp-usar-forma` no Compendium: lançador universal que resolve o item da técnica com fallback por `forma_id`, nome do item e seletor de Formas quando há mais de uma.
- Reforça a suíte de testes com a regressão dos tipos de dano nas Formas (piso, níveis) e sobre os props gerados no export do Compendium.

### Validação

- `node --test`: 157 testes aprovados, 0 falhas.

## [0.5.18] - 2026-08-08

- Cria o Compendium de Arte `Night Assassin's Arte`, um pack de Items CSB que cataloga os ícones das Respirações disponíveis em `assets/icons` por caminho `modules/<id>/assets/icons/*.webp`.
- Move os ícones para `assets/icons/` e inclui a pasta no `module.zip` do release, garantindo que as imagens cheguem ao Foundry.
- Usa o ícone `resp_agua.webp` como arte das onze Formas da Respiração da Água no Compêndio de Items.
- Adiciona `tools/build-asset-sources.mjs` para gerar o Compendium de Arte na pipeline de release.

## [0.5.17] - 2026-08-08

- Torna cada Forma de Respiração rolável diretamente no Item Container da aba Skills, usando o Item vinculado e o Actor dono da ficha.
- Adota `respiracao_da_agua.json` como fonte editorial das onze Formas da Água no Compêndio CSB.
- Aumenta a legibilidade do Controle GM e remove os retratos dos combatentes.

## [0.5.16] - 2026-08-08

- Adiciona o template CSB equipável de Forma de Respiração e as onze Formas oficiais da Respiração da Água como Items reais.
- Publica o Compendium `Night Assassin's Respirações` e inclui sua construção automática no release.
- Adiciona à aba Skills um Item Container dedicado às Formas de Respiração, filtrado pelo template correto.
- Implementa níveis 1–4, requisitos, custos, ações, dano, estados, recargas, cargas, usos diários e encadeamentos das onze Formas.
- Integra os efeitos da Respira…701 tokens truncated… e padroniza novos títulos visuais em Orbitron 16px.
- Torna o migrador compatível com componentes CSB organizados em painéis ou tabelas.

## [0.5.11] - 2026-08-07

### Adicionado

- Botão `DESCANSO` no template Slayer e macro canônica `Night Assassins Gerenciar Descanso` no Compendium.
- Descanso de Campo, Descanso Completo e Recuperação Profunda com rebaixamento automático quando o repouso é interrompido.
- Confirmação obrigatória do GM e registro `descanso_slayer_dados` para aplicar a regra antiabuso.
- Atualização atômica de PDV, PDR, Fôlego, Exaustão e status autorizados.
- Recuperação Profunda com testes opcionais de Fratura e Corrupção e devolução explícita de PDV máximo perdido por Ferida.
- Integração da Respiração da Recuperação: Sono Completo pode remover Fadiga Corporal, Espiritual e Mental; `Ofegante` continua exigindo sua remoção própria.

### Corrigido

- Descanso de Campo usa literalmente `1d4 × VIT`, em vez de rolar vários d4.
- PDR restaurado considera `metal_slayer_pdr_bonus` e grava a key canônica `pdr_slayer_gasto_valor`.

### Validação

- Testes cobrem interrupção, recursos, Fôlego, Exaustão, Fadigas, tratamentos profundos, macro, UUID do Compendium e export do template.

## [0.5.10] - 2026-08-07

### Adicionado

- Fôlego de Combate do Slayer com máximo `2 + FDV final` e campo persistente `folego_slayer_atual` no template.
- O GM preenche o Fôlego de todos os Slayers ao iniciar o combate e recupera 1 no início de cada turno, limitado ao máximo.
- SPEC de Estado Altruísta e Mundo Transparente registra requisitos, ações, custos, duração, alvos por UUID e integrações com acerto, defesa e dano.

### Corrigido

- O ganho único de `2d6` PDV do Mestre de Batalha foi fixado pela regra canônica da mesa no nível 11, Rank S.

### Validação

- Testes cobrem fórmula do máximo, preenchimento no combate, recuperação por turno, export do Actor e pacote global CSB.

## [0.5.9] - 2026-08-07

### Adicionado

- Hidden Attribute `deslocamento_slayer` com a fórmula `${7+dex_display}$`.
- A aba Combate mostra `DESLOCAMENTO` e o valor em metros diretamente na ficha.
- O migrador do template passou a ser idempotente para as linhas de Status e aceita o template namespaced já migrado.
- SPECs iniciais de Descanso, Vida e Morte e Classes registram os contratos antes da implementação dos serviços.

### Validação

- Testes verificam DEX 4 = 11m, modificadores de Status e a presença do cálculo no Actor e no pacote global CSB.

## [0.5.8] - 2026-08-07

### Corrigido

- Sangramento, Hemorragia e Envenenamento agora exigem fórmula de dano e quantidade de turnos definidas pela fonte antes de serem salvos.
- O gerenciador mostra cabeçalhos explícitos para `Dano/turno`, `Turnos`, `Pilhas`, `Teste`, `CD` e `Fonte`, com largura suficiente para os campos mecânicos.
- Dano contínuo é aplicado no início do turno pelo GM autoritativo, reduz a duração uma vez por turno e expira exatamente ao chegar a zero.
- O chat informa o dano causado e quantos turnos permanecem.
- Estados antigos incompletos não causam dano nem consomem duração; o GM recebe um aviso para completar a configuração.

### Validação

- Testes cobrem validação obrigatória, progressão `3 → 2` e proteção contra Sangramento incompleto.

## [0.5.7] - 2026-08-07

### Corrigido

- Exaustão continua acumulativa nos níveis 1–8; o marco 5 agora deriva o PDV atual das parcelas numéricas canônicas e não de Labels/CSS contaminados.
- A rolagem de Acerto recuperou a seleção do tipo de ação, mantém uma tentativa por vez e ganhou `Encerrar sequência`, que nunca dispara uma rolagem adicional.
- As mensagens de Acerto deixaram o card CSS estreito e voltaram a usar o cartão nativo da rolagem com um resumo textual simples.
- A macro de dano do Compendium agora é apenas a entrada do serviço canônico do módulo, eliminando duas implementações concorrentes.
- Dano volta a ser rolado em parcelas separadas, preservando tipo de ação, tipos de dano, crítico, Marca do Caçador, Dice So Nice e total final.
- Dano/Ferida em Slayer sem ownership é encaminhado automaticamente ao GM; gasto de PDR e economia de ações continuam atualizados no atacante.
- O Controle do GM identifica Slayers pelas keys `*_slayer_*`, usa o nome do Actor como fallback e lê os campos numéricos de PDV/PDR antes dos Labels.
- O painel mantém compatibilidade com as keys antigas do Oni, mas exibe o recurso correto como PDK.

### Validação

- Suíte local ampliada para 120 testes, incluindo cancelamento do Acerto, Exaustão 5 com Label contaminado, fallback de Slayer no painel e dano automático no Slayer.

## [0.5.6] - 2026-08-07

### Corrigido

- A Marca do Caçador voltou a ler os sete atributos finais `vit_display`, `dex_display`, `for_display`, `car_display`, `fdv_display`, `int_display` e `sab_display`.
- A leitura usa `_display` primeiro, `_config` como fallback e `atr_*_valor` somente para fichas antigas.
- O parser interno da Marca remove blocos de estilo antes de extrair números, evitando interpretar `css2`, pesos e tamanhos de fonte como atributos.
- Adicionados testes garantindo a escrita dos sete `*_marca_temp` e a integração de cada temporário com seu respectivo `_display` no template Slayer.

## [0.5.5] - 2026-08-07

### Corrigido

- Exaustão 5 agora calcula metade do Hidden Attribute numérico `pdv_slayer_conta_atual`.
- O motor não usa mais diretamente o Label HTML `pdv_slayer_atual_valor_display`, cujo CSS podia fazer `css2` ser interpretado como PDV 2 e causar apenas 1 de dano.
- O fallback remove blocos `<style>` antes de interpretar Labels antigos.
- Adicionado teste com o HTML real da ficha: PDV atual 14 resulta em 7 de dano de Exaustão.

## [0.5.4] - 2026-08-07

### Acerto sequencial

- A quantidade informada agora representa o máximo de tentativas da técnica, não um lote de dados simultâneo.
- Cada Acerto é rolado e publicado individualmente; a tentativa seguinte só ocorre depois de o jogador confirmar `Acertou` ou `Errou`.
- O jogador pode marcar `Encerrar a sequência depois deste resultado` para parar antes do limite sem perder a classificação da tentativa atual.
- Ao final, o chat informa tentativas realizadas, acertos, erros e interrupção antecipada.
- O fluxo aguarda a animação do Dice So Nice quando a API correspondente está disponível.

### Interface

- O diálogo de Acerto foi reorganizado com leitura mais clara do atributo, fórmula, limite de tentativas, CD, bônus e visibilidade.
- A confirmação de cada tentativa usa um modal compacto com resultado destacado e somente duas decisões principais.

## [0.5.3] - 2026-08-07

### Corrigido

- O gerenciador deixou de apresentar campos de dano para condições que não causam dano periódico.
- Somente Sangramento, Hemorragia, Envenenamento, Corroído e Em Chamas são processados como dano no início do turno.
- Sangramento, Hemorragia e Envenenamento não inventam mais fórmula ou três turnos: ambos vêm da técnica que aplicou o status.
- Corroído mantém fórmula da fonte e empilhamento de dados; Em Chamas permanece fixo em `1d4` e não empilha.
- Ferida continua sendo tipo de dano que reduz o PDV máximo, sem checkbox de status duplicado.

## [0.5.2] - 2026-08-07

### Arquitetura documentada

- Adicionada a especificação completa das 35 condições do Slayer, exigindo aplicação, fonte, pilhas, duração, efeito, salvaguarda, remoção e teste automatizado.
- Definido que os status serão `ActiveEffect` nativos embutidos no Actor e registrados em `CONFIG.statusEffects` no Foundry v14.
- Os campos `status_slayer_*` do CSB passam a ser tratados como espelho de compatibilidade durante a futura migração, não como a autoridade final do estado.
- Documentadas as integrações obrigatórias com Token, Combat, Combatant, alvos, socket do GM e `DialogV2`/`ApplicationV2`.

### Importante

- Esta versão publica a especificação de migração. O motor existente ainda não foi convertido para Active Effects nativos e não deve ser apresentado como concluído.

## [0.5.1] - 2026-08-07

### Corrigido

- O modal de Acerto agora aceita entre 1 e 20 rolagens independentes para técnicas com múltiplos ataques dentro da mesma ação.
- Cada resultado é publicado separadamente como `Acerto 1/N`, sem consumir ações adicionais.
- A macro canônica de Acerto deixou de carregar a implementação antiga em `Dialog` V1 e agora chama o serviço `rollHit` em DialogV2 do módulo.

### Regra preservada

- Quantidade de Acertos não é quantidade de Ações. Uma técnica pode realizar múltiplos Acertos consumindo uma única Ação de Ataque, Especial, Única ou Completa.

## [0.5.0] - 2026-08-07

### Adicionado

- Economia de ações do Slayer com Movimento, Ataque e Especial por turno; Única e Reação por rodada; e bônus temporários configuráveis.
- Ação Completa consome Movimento e Ataque na mesma atualização; Ação Única mantém teto absoluto de uma por rodada.
- Hooks autoritativos do GM restauram ações no Combat nativo sem depender da interface do Combat Tracker Dock.
- Macro **Gerenciar Ações** no Compendium, com saldo, deslocamento derivado de `7 + DEX`, consumo manual e restauração.
- O modal de dano agora consome uma vez cada tipo de ação usado e agrupa o estado da ação com o gasto de PDR na atualização do atacante.
- Template Slayer e pacote global do CSB incluem botão, resumo e armazenamento oculto da economia de ações.

### Limites conhecidos

- Ação Épica terá um fluxo próprio com autorização do GM, custo de Fôlego, Forma Final, Marca e Colapso; não foi reduzida a um contador comum.
- Ações Lendária, de Covil e de Vilão pertencem ao futuro motor Oni/chefes.
- Escalada e outros movimentos que descontam metros conforme decisão do Mestre ainda exigem a futura camada de posicionamento.

## [0.4.1] - 2026-08-07

### Corrigido

- Vantagem e demais status agora são reconhecidos quando o Custom System Builder devolve `status_slayer_dados` envolvido em HTML ou com entidades `&quot;`.
- Teste de integração confirma que Vantagem persistida percorre o serviço de rolagem e produz a fórmula final `2d20kh1`.

## [0.4.0] - 2026-08-07

### Adicionado

- Contrato v2 de status com fórmula de dano, duração, pilhas, fonte e salvaguarda por condição.
- Motor autoritativo do GM ligado ao Combat nativo: início e fim de turno são processados uma única vez e continuam compatíveis com Combat Tracker Dock.
- Sangramento, Hemorragia, Envenenamento, Corroído e Em Chamas agora causam dano real no início do turno; duração é decrementada e o estado expira.
- Confuso rola `1d4` no início do turno; Distraído é removido no início do turno; Silenciado, Suprimido e Hipotermia executam salvaguarda quando configurada.
- Vulnerável e Exaustão 6 dobram dano recebido de ataques. Dano de Ferida do Slayer atualiza `pdv_slayer_dano_ferida` separadamente.
- Exaustão 3 bloqueia movimento, nível 5 retira metade do PDV atual uma única vez, nível 7 retira o turno sem bloquear Defesa e nível 8 mata o Slayer e impede cura.
- Corrupção e Regeneração Suprimida reduzem cura pela metade; Corrupção drena FDV por pilha. A API de dano aceita o contexto demoníaco para aplicar o bônus recebido.
- Paralisia causa falha automática em FOR/DEX fora da Defesa. Dados antigos de status são migrados de forma compatível ao salvar.

### Limites conhecidos

- Regras dependentes de geometria ou contexto do ataque adjacência, corpo a corpo, fonte exata do medo e deslocamento em metros exigem metadados da futura camada de ataque/posicionamento; o motor não inventa essas informações.
- Ações de tratamento, água, calor, meditação, ajuda de aliado e Sono Completo permanecem remoções explícitas pelo gerenciador até o sistema de descanso ser implementado.

## [0.3.1] - 2026-08-07

### Adicionado

- Efeitos reais de Vantagem, Desvantagem, Cegueira Parcial, Surdez Parcial, Fratura, Desequilibrado, Desorientado, Flanqueado e Encorajado nas rolagens aplicáveis.
- Fadiga Mental aplica Desvantagem em Iniciativa e SAB; Fadiga Espiritual aplica `-2` em resistências de FDV e `+1 PDR` nas técnicas com custo.
- Fadiga Corporal impede crítico; Frenesi, Desorientado e Distraído impedem Reações.
- Exaustão aplica progressivamente `-1 Ataque/Dano`, `-2 DEX`, Desvantagem no Acerto e incapacidade nos níveis severos já alcançados.
- Atordoamento, Suprimido e Sonhando impedem testes, ataques e dano enquanto ativos.

### Pendente

- Dano contínuo, duração e remoção por turno, Vulnerável no dano recebido, Confuso e salvaguardas serão ligados ao motor de combate na próxima etapa.

## [0.3.0] - 2026-08-07

### Adicionado

- Catálogo canônico dos 35 status aplicáveis ao Slayer, separado de Resistências e Dano de Ferida.
- Macro **Gerenciar Status** no Compendium, com seleção múltipla e Exaustão acumulativa de 0 a 8.
- Persistência atômica em `status_slayer_dados`, `status_slayer_resumo` e `status_slayer_exaustao`.
- Botão e resumo de status no template Slayer canônico e no pacote global do CSB.

### Observação

- Esta versão entrega o contrato e o gerenciamento manual. Gatilhos distintos de início/fim de turno serão implementados no motor de combate por regra específica de cada status.

## [0.2.7] - 2026-08-07

### Corrigido

- A macro **Gerenciar Resistências** agora lê o `scope` enviado por `Macro.execute`, resolvendo corretamente o Actor da própria ficha.
- O botão retorna texto vazio ao CSB depois de abrir o modal, impedindo `Uncomputable token "object"` no processamento da Label.

## [0.2.6] - 2026-08-07

### Adicionado

- Macro **Gerenciar Resistências** no Compendium, com seleção múltipla dos 18 tipos oficiais de dano.
- Serviço persistente que salva as keys canônicas e um resumo legível das Resistências no Actor Slayer.
- Campos `status_slayer_resistencias_dados`, `status_slayer_resistencias_resumo` e `pdv_slayer_dano_ferida` no template canônico.

### Corrigido

- Dano comum do Slayer padronizado como `pdv_slayer_dano_tomado` em ficha, serviço e testes.
- PDV máximo e atual agora descontam corretamente `pdv_slayer_dano_ferida`.
- Botão de Resistências conectado à macro do Compendium por UUID estável.
- Tabela provisória `tes` renomeada para `combat_slayer_table`.

## [0.2.5] - 2026-08-07

- Os botões do template Slayer agora executam as macros pelos UUIDs estáveis do Compêndio do módulo e enviam o UUID do Actor separadamente.
- Adicionados os Compêndios de Actor `Night Assassin's Slayer` e `Night Assassin's Onis` ao manifesto e ao build de release.
- Corrigidos todos os botões de atributo e perícia do Slayer, incluindo Acerto, Bloqueio, Esquiva e Investigação.
- Corrigido o pacote de importação do template para o formato oficial do CSB (`isCustomSystemExport`, `actors[]`, `items[]`); o export anterior era um Actor bruto e podia abrir a ficha sem montar `header` e `body`.
- O template de Caçador foi promovido para `Slayer_template_atual` e passou a usar `nome_slayer`, `pdv_slayer_*` e `pdr_slayer_*`.
- Corrigidos o Label numérico de PDV atual, barras de PDV/PDR, espaços em keys de dropdown, `vit_display`, `atr_fdv_valor`, `dex_nvl7`, `car_nvl7` e a duplicidade de `metal_esquiva_bonus`.
- Snapshots automáticos padronizados nos níveis 1, 3 e 7.
- Painel do GM, serviço de dano, macro standalone e Compendium atualizados para o contrato Slayer.
- A migração do Oni para `pdv_oni_*` e `pdk_oni_*` permanece para a próxima fase.
- Redesenhado o Controle GM como monitor compacto persistente, com atualização automática enquanto permanece aberto.
- O painel agora mostra somente nome, PDV e PDR, em divisórias separadas para Caçadores e Inimigos/Onis.
- Adicionado fechamento explícito pelo botão interno e pelo botão do DialogV2; tipografia migrada para Orbitron.
- Corrigida a documentação: o módulo sincroniza macros, mas não edita nem reconecta automaticamente botões, Labels ou componentes do template CSB.
- Adicionados exemplos manuais usando nomes canônicos das macros e `actorUuid: entity.uuid`.
- Documentadas a instalação pelo manifesto e a instalação manual pelo `module.zip`.
- Registrado o estado das fichas: Caçador 2.0 e Oni Alpha 0.01.

## [0.2.4] - 2026-08-06

- Unificada a leitura de atributos das rolagens em `vit_display`, `dex_display`, `for_display`, `car_display`, `fdv_display`, `int_display` e `sab_display`.
- Corrigidos os serviços internos de teste, acerto e dano, que ainda consultavam `atr_*_valor`.
- Dano de Ferida agora é separado do dano comum e acumulado em `pdv_oni_dano_ferida`, destinado à redução permanente do PDV máximo.
- Dano comum continua acumulado exclusivamente em `pdv_oni_dano_tomado`.

## [0.2.3] - 2026-08-06

- Restaurado o cartão nativo de rolagem do Foundry, agora com uma rolagem separada por componente de dano.
- Exibidos tipo e subtotal de cada componente, incluindo a Marca do Caçador como Dano de Ferida.
- Corrigido o total enviado ao relay e acumulado em `pdv_oni_dano_tomado` quando existe alvo marcado.
- Adicionado aviso explícito quando a rolagem é feita sem alvo marcado com `T`.
- O modal de autorização do GM agora mostra a divisão do dano por componente.
- A sincronização automática passa a atualizar macros gerenciadas já existentes no mundo.

## [0.2.2] - 2026-08-06

- Reconstruído o Controle GM com CSS externo compatível com a sanitização do `DialogV2`.
- Adicionados cards responsivos, retratos, barras reais de PDV/PDR, porcentagens, busca e abertura direta da ficha.
- Corrigidos os nomes legíveis das Habilidades Especiais.
- Removidos do painel NPCs que possuem recursos, mas não possuem `nome_cacador`.

## [0.2.1] - 2026-08-06

- Corrigida a expectativa de instalação: o GM agora importa automaticamente as seis macros canônicas do Compendium para uma pasta mundial **Night Assassins**.
- A macro **Controle GM** é criada com acesso exclusivo do GM.
- As cinco macros de jogador são criadas como observáveis e executáveis pelos jogadores.
- A sincronização cria somente macros ausentes e não duplica documentos existentes.

## [0.2.0] - 2026-08-06

- Adicionada confirmação manual de crítico à macro de dano; o total final é dobrado antes da resistência.
- Ampliado o relay GM com autorização, resistência e os 18 tipos de dano oficiais.
- Adicionada a macro **Night Assassins Controle GM** ao Compendium, com barras de PDV/PDR e resumo dos Caçadores.
- Mantido o Dice So Nice sobre a rolagem original; o chat destaca o total pós-crítico.

## [0.1.2] - 2026-08-06

- Declarado o canal socket do módulo no manifesto.
- Adicionado modal `DialogV2` para o GM autorizar ou recusar dano solicitado por jogadores.
- Ampliado o tempo de resposta para 60 segundos enquanto o GM analisa o pedido.
- O dano só é aplicado depois da autorização explícita do GM.

## [0.1.1] - 2026-08-06

- Adicionado Compendium com cinco macros canônicas de Night Assassins.
- Adicionadas configurações de mundo para automação da ficha e relay de dano.
- Adicionado pipeline reproduzível para gerar o pack ClassicLevel na Release.
- Corrigida a distribuição que anteriormente publicava apenas o motor do módulo.

## 0.1.0 - 2026-08-04

- Migração das macros `na-roll-mode.js`, `na-acerto-roll.js`, `na_roll_damage.js` e `na-attribute-level-snapshot.js` para módulo ESM.
- Automação da Marca do Destino integrada ao `updateActor`.
- Suporte a DialogV2, ApplicationV2 e persistência em `actor.system.props`.
- Testes unitários com `node:test`.

## [2026-08-25] TANG-ROU Origens Oni: arquitetura em camadas + valores oficiais auditados

**Tipo:** correção + otimização (template CSB)
**Arquivo(s):** ools/migrate-oni-template.mjs, src/templates/actors/oni-template.json, ests/oni-template.test.mjs
**Mudança:** Substituídos os 2 switchCase gigantes de PDV/PDK por origem por 3 camadas de dados (origem_pdv_fixo, origem_pdk_fixo, origem_pdk_fdv_mult) + 2 contas puras sem fallback (origem_oni_pdv_inicial, origem_oni_pdk_inicial), com Exterminador Corrompido como único condicional. Corrigidos 9 valores de PDV e 7 de PDK contra as Origens oficiais (Corte Pálida 18, Maré Negra 20/17, Raiz Podre 23/16, Realidade Distorcida 17, Tela do Submundo 18/20, Outras Terras 18/19, Transfigurado 24/16, Eco Eterno 18/19, Chama Negra 20/19). Confirmado pelo Operador: NVL 9 = +20 PDK (+10 nível +10 Pulso de Sangue). Novo painel "Origem Recursos Iniciais" na aba Config/Dados.
**Performance:** 21 fórmulas switchCase independentes → 3 tabelas + 2 contas; zero fallback nas contas derivadas.
**Status:** ✅ completo (865/865 testes) pendente validação visual no Foundry

## 0.11.23 - 2026-08-26

- Oni: removidos Hidden Attributes inválidos `"$"`, aliases inconsistentes e componentes Slayer; recursos, ações e fórmulas usam somente keys Oni canônicas.
- Slayer: restauradas as keys persistentes da Marca, `metal_bloqueio_bonus` e flags de Interlúdio.
- Testes: 872/872; Compendium de templates reconstruído localmente.

## [Unreleased] Recuperação do contrato Oni e diagnóstico GM

- Template Oni restaurado a partir do export oficial do operador; somente PDV N2/N5 divergem do export para obedecer literalmente às fórmulas fornecidas.
- Cadeias `pdv_oni_nvl1..20` e `pdk_oni_nvl1..20` travadas por regressão literal.
- `RESETAR FICHA` removido dos templates, API, serviços e testes.
- `GERENCIAR AÇÕES` passou a aceitar Oni e persistir `acoes_oni_dados`/`acoes_oni_resumo` sem misturar chaves Slayer.
- Diagnóstico automático filtrado adicionado com Journal exclusivo de GM e relay de erros dos jogadores.
- Validação local: 905/905 testes; GitNexus CRITICAL por 21 fluxos compartilhados em `action-service.mjs`; runtime Foundry v14 pendente.
- Botão superior `Atributos` removido também da Slayer; grades de atributos preservadas nas duas fichas.
- Fluxo compartilhado Slayer/Oni corrigido: Cancelar encerra silenciosamente, entrada Discord mostra contador e distribuição exibe os dados rolados com selects 1–4 e estado visual de uso.
- Validação local atualizada: 912/912 testes; runtime Foundry v14 pendente.
- Motor Vida e Morte ganhou toggle mundial próprio e deixou de reagir a updates genéricos do Actor; somente alterações nas seis props de vida/morte com PDV Slayer estável entram em `reconcileActor`.
- Escrita final de `lifePatch` agora exige snapshot alterado e estado de combate relevante, reduzindo recomputações CSB inúteis.
- Validação local atualizada: 917/917 testes; criação/reload e dano real ainda exigem gate no Foundry v14.
- Slayer adotada integralmente de `MACRO-NA-FOUNDRY/TEMPLATE_SLAYER_ATUALIZADO.json`; removido somente o label provisório que chamava `NAAttrLevel00001`.
- Template do módulo, import CSB e Actor intermediário do Compendium conferidos como estruturalmente idênticos à fonte oficial após essa única remoção.
- Validação local atualizada: 918/918 testes; runtime e visual Foundry v14 pendentes.

## [2026-08-28] Encerramento pós-v0.11.38

- Release `v0.11.38` confirmada no workflow `33217182304`.
- Sessão de @MAKO-MORI e @TANG-ROU encerrada com handoff formal.
- Dezoito solicitações registradas como `TASK-001` a `TASK-018`, todas em `TODO`.
- Próximo gate obrigatório: validação N1–N20 de Slayer/Oni no Foundry v14.

## [2026-08-29] Backlog integral do projeto

- As 910 linhas de `tasks/todo.md` foram lidas e classificadas integralmente.
- Demandas reais consolidadas em 33 TASKs canônicas, todas `TODO`.
- Prompts genéricos de segurança, UX e performance foram convertidos em critérios próprios do módulo, sem importar exemplos React/pnpm.
- Nenhum código, template, versão ou release foi alterado.

## [Unreleased] Hotfix Slayer N1 e guarda Vida e Morte

- Snapshot Slayer N1 com valores padrão `0` deixou de ser classificado como concluído; mudar para `nvl_1` volta a abrir a criação automática de atributos.
- Vida e Morte agora exige nível 1, sete snapshots N1 positivos e PDV total positivo antes de reagir a updates.
- 2 regressões novas; suíte completa `920/920`, 166 suítes, 6,82s.
- Runtime Foundry v14 e release permanecem pendentes.

## v0.11.46 2026-08-30

- Consolidação do hotfix de combate Oni/Slayer: ações, crítico como dano final e fila Dice So Nice aguardada.
- Regeneração Oni integrada ao runtime e à macro de ações.
- Dano desarmado Oni restaurado conforme a progressão oficial N1–N20.
- Encadear Forma restrito a Exterminador Corrompido.
- Sincronização automática de macros preservada.
