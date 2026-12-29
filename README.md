# Game Copilot · Green Hill e Super Mario World

**Com 49 anéis, vale procurar mais um. Com 50, a prioridade muda para conservar o saldo até a placa.** Quem está correndo contra o relógio pode passar direto. O mesmo ato de Sonic the Hedgehog (Mega Drive, 1991) gera três orientações conforme a sessão.

Evolução do [Game Copilot de Thiago Poiani](https://github.com/thpoiani/dio-spec-driven-development-hands-on) para o desafio DIO / CI&T. As fitas são telemetria simulada. NestJS e TypeScript processam os eventos via MQTT e imprimem a página que justifica cada dica.

## Rode primeiro a fita de coleta

Na raiz, com Node 22+, npm e Podman iniciado com `podman compose` disponível, deixe a porta 1883 livre para o EMQX. No Windows, inicie a máquina do Podman antes da demo.

```bash
npm install
npm run demo -- game=sonic-the-hedgehog fita=completionist speed=2
```

**Saída do console** · trecho da execução com Node 24 e um broker MQTT local Aedes, usando a opção adicional `--external-broker`. O modo padrão inicia EMQX pelo Podman. Os tempos representam a fita.

```text
[960ms] [progression-advisor] (perfil: completionist)
  Green Hill Zone · Act 2 — Falta 1 anel. Chegue à placa com pelo menos 50 anéis para abrir a fase especial.
  evidência: openwiki/sonic-the-hedgehog/levels/green-hill-2.md

[1080ms] [progression-advisor] (perfil: completionist)
  Green Hill Zone · Act 2 — Conserve os anéis até a placa e salte no anel gigante para entrar na fase especial.
  evidência: openwiki/sonic-the-hedgehog/levels/green-hill-2.md
```

| Fita | Sinal observado | Conselho em Green Hill |
|---|---|---|
| casual | Ato 1 em 81 s, sem sequência de coleta | Seguir até a placa. No ato 3, esperar a bola se afastar para atacar Robotnik. |
| completionist | Quatro grupos coletados no ato 2 | Calcular a diferença para 50 e avisar quando chegar ao limiar. |
| speedrunner | Ato 1 em 31 s, sem desvio | Passar pela placa e seguir para o próximo ato. |

```bash
npm run demo -- game=sonic-the-hedgehog fita=casual
npm run demo -- game=sonic-the-hedgehog fita=speedrunner
npm run demo
npm run demo -- game=super-mario-world fita=completionist
npm run demo -- game=super-mario-world fita=speedrunner
npm run broker:down
```

Sem argumentos, a demo roda Mario casual e mostra o loop da Forest of Illusion. Use `speed=0` para eliminar as pausas da fita. Com um broker próprio já ouvindo em 127.0.0.1:1883, acrescente `--external-broker` e encerre esse broker separadamente. Execute um jogo por vez.

## Como um motor atende aos dois jogos

1. A [seleção](src/game/selection.ts) aceita apenas jogos e fitas conhecidos. O Nest carrega o índice do jogo em [OpenWiki](openwiki/quickstart.md).
2. O [profiler](src/domain/profiler/infer-profile.ts) considera os mesmos sinais nos dois jogos. Até o quinto evento, o advisor usa casual provisoriamente. Uma mediana inferior a 60 s sem saídas alternativas indica speedrunner. Depois vêm duas saídas alternativas ou quatro coletas para completionist. O restante é casual.
3. A [progressão](src/domain/progression/progression-rules.ts) mantém o estado por sessão. Cada **Strategy** devolve mensagem e página relativa. Mario usa saídas, castelos e power-ups. Sonic lê o ato e compara o saldo atual do HUD com o limiar da wiki. O serviço comum monta a recomendação, evita repetições e publica no mesmo tópico.
4. O [WorldAdvisor](agents/world-advisor/README.md) é opcional. A mudança de perfil informa o jogo para filtrar as páginas lidas pelo MCP. Não é preciso usar OpenRouter para as seis demos. Se optar pelo agente, guarde a chave apenas no arquivo local indicado no guia.

## O recorte e a evidência

O [guia do Sonic Stadium](https://www.sonicstadium.org/articles/features/zone-guides-sonic-the-hedgehog-16-bit-r569/) foi convertido em [uma zona](openwiki/sonic-the-hedgehog/areas/green-hill.md) e três atos com prosa, fontes e YAML. No [ato 2](openwiki/sonic-the-hedgehog/levels/green-hill-2.md), o valor de `special-rings` determina o conselho. Em Sonic, `inventory_opened` representa uma leitura do HUD. O valor de `rings` é um saldo e pode diminuir. A fita não prova que o jogador saltou no anel.

Ficam de fora outras zonas, a contagem de esmeraldas, a fase especial jogável, emulação e captura de tela. A demo pressupõe esmeraldas pendentes e uma sessão por fita. O perfil é uma heurística, não uma medição de habilidade.

## Do requisito ao teste

[Spec](docs/specs/green-hill.md) · [Ticket](docs/specs/ticket-green-hill.md) · [ADR 0003](docs/adr/0003-green-hill.md) · [Testes de Green Hill](tests/green-hill.test.ts) · [Arquitetura](ARCHITECTURE.md)

```bash
npm test
npm run typecheck
npm run check:wiki
cd agents/world-advisor
uv run --frozen pytest -q
```

Os testes TypeScript usam a wiki real e um substituto do barramento. A suíte Python requer uv e simula MCP, modelo e MQTT. Uma regressão identificada no ciclo foi a dupla inscrição do profiler no Nest. O teste reproduziu a inferência no terceiro evento e passou após remover a inscrição repetida.
