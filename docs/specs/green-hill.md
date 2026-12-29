# Green Hill com um só motor

## Problema e decisão
Quem joga Sonic 1 (Mega Drive) pode passar pela placa e perder a entrada da fase especial. O perfil muda o conselho útil antes da chegada. Na entrevista, Sara escolheu Green Hill, anéis e acesso ao Special Stage. As convenções abaixo são decisões de implementação propostas pelo agente.

## Histórias e contrato
- Como colecionadora, quero saber quantos anéis faltam no ato atual. Com 49 falta um. Com 50 ou mais, preciso conservar o saldo até a placa e saltar no anel gigante. A oportunidade é opcional, nos atos 1 e 2, assumindo esmeraldas pendentes.
- Como jogadora casual, quero uma orientação simples. Como speedrunner, quero seguir direto. No ato 3 quero uma dica de Robotnik, sem promessa de fase especial.
- Como mantenedora, quero executar Mario sem argumentos e selecionar Sonic com game=sonic-the-hedgehog. Um jogo por execução e broker isolado. Sem sessões simultâneas de títulos diferentes.
- Mesmos sete tópicos. area_entered identifica a zona, level_started inicia o ato e zera a observação anterior. inventory_opened representa uma leitura do HUD, sem inventário literal. rings é saldo opcional inteiro não negativo, collect indica um grupo coletado e check apenas consulta. Sem saldo confiável, comunicar a meta sem estimar a diferença. level_completed encerra a dica. boss_engaged identifica o confronto.
- Mesma inferência após cinco eventos. Mediana abaixo de 60 s sem saídas secretas tem prioridade. Quatro coletas ou duas saídas alternativas indicam completionist. Demais casos são casual. Fitas de Sonic usam saída normal. O anel gigante não é uma saída obrigatória.
- A wiki contém o limiar e os textos por perfil. Evidências devem existir no jogo escolhido. O agente opcional só pode citar páginas recuperadas daquele jogo.

## Limites e validação
Sem emulação, outras zonas, inventário de esmeraldas, otimização de recorde ou garantia de acesso após a placa. Testar fronteira 49/50, troca de ato, perfis reais, regressão Mario e isolamento de fontes. OpenRouter fica fora dos testes.
