# Grow a Garden 2D — v14.5

Jogo de fazenda em HTML/CSS/JavaScript, sem etapa de build. Abra `index.html` com um servidor local (por exemplo, Live Server no VS Code) ou publique os arquivos na raiz de um site HTTPS como GitHub Pages.

## Destaques v14.5

- Layout de viewport fixo: a página não rola; menus, painéis e a área da fazenda têm rolagem interna quando necessário.
- Layout responsivo para desktop, celular em pé e celular deitado; no retrato, o menu abre sobre a horta sem comprimir a fazenda.
- Fazendas pequenas ajustam o tabuleiro à largura e altura disponíveis; fazendas grandes usam rolagem interna e zoom.
- Arrastar sobre canteiros planta/colhe um canteiro de cada vez; o botão “Mover horta” alterna para o gesto de navegação.
- Timer de crescimento em cada canteiro, aviso de colheitas prontas após ausência e meta diária compacta.
- Save com chave persistente e migração de versões anteriores. Atualizar o jogo não apaga o progresso.
- Botão “Começar novo jogo” com confirmação explícita; cancelar preserva o save. A exclusão está bloqueada durante a fazenda compartilhada.
- XP calculado pelo tempo de espera: cenoura 1+3, batata 2+5, teto de 3.000 XP e taxa máxima de 3× a taxa da cenoura. A tabela completa está em `TABELA-XP-v14.5.md` e `.json`.
- Expansões graduais a cada cinco níveis: 3×3, 4×4, 5×5, 6×6, 7×7 e assim por diante.
- Dez missões diárias e setenta semanais, separadas por categoria e com alvos semanais mais exigentes.
- Encomendas ficam progressivamente mais difíceis e pagam acima da venda individual das mesmas frutas, considerando mutações.
- 12 ovos normais com chances progressivas do Cachorro Orelha e ovo Legends garantido por 30.000.000 moedas.
- 105 artes SVG individuais de frutas, com paleta visual por raridade e sem filtros pesados.
- Compras de sementes e vendas de frutas de clientes exigem aprovação do host; ignorar bloqueia apenas aquele jogador por três minutos. Encomendas não usam aprovação.
- Expulsão de participantes pelo host, fazenda compartilhada e botão “Pegar tudo” para todos preservados.
- Modo escuro com contraste revisado, cabeçalho preto e painel de probabilidades dos ovos que mantém o estado aberto nas atualizações.

## Testes

- `npm test` — verificações estruturais e smoke tests simulados.
- `npm run test:structure` — sintaxe, HTML, CSS, recursos e requisitos estruturais.
- `npm run test:runtime` — simulação do runtime, economia, XP, ovos, pedidos, permissões e save.

O relatório `RELATORIO-TESTES-v14.5.md` diferencia os testes automatizados e de navegador dos testes externos que dependem de serviços/contas reais.

## Spotify

O jogo aceita somente links HTTPS de uma música (`track`) ou playlist (`playlist`) e cria o embed oficial do Spotify com permissão `encrypted-media`. A música completa não pode ser garantida pelo código do jogo: a reprodução depende da conta, da faixa, da região e das condições impostas pelo próprio Spotify. O jogo não converte prévias em reprodução integral nem baixa/retransmite áudio. Cada jogador escolhe sua própria música; ela não é compartilhada pela sala.

## Multiplayer

O multiplayer é P2P via PeerJS e mantém a fazenda compartilhada. Os testes locais simulam validação, aprovação, recusa, bloqueio individual, duplicatas e expulsão, mas não comprovam conectividade PeerJS real. Para validar uma implantação pública, teste com dois computadores em redes externas.
