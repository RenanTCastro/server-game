# Rua de Cima x Rua de Baixo — servidor

Este pacote entrega o jogo e conecta os jogadores no modo online.

## Rodar no seu computador

1. Instale o Node.js 18 ou mais novo (https://nodejs.org).
2. Abra o terminal nesta pasta e rode:

       npm install
       npm start

3. Abra http://localhost:3000 no navegador.

Amigos na mesma rede Wi-Fi entram pelo IP do seu computador, por exemplo http://192.168.0.10:3000.

## Colocar na internet

Serve qualquer hospedagem que rode Node.js e aceite WebSocket (um VPS, Render, Railway, Fly.io e parecidas).

- Comando de instalação: `npm install`
- Comando para iniciar: `npm start`
- A porta vem da variável `PORT`. Sem ela, o servidor usa 3000.
- Hospedagem que só entrega arquivos (sem rodar Node) não serve para o online.

As salas ficam na memória de um processo só. Rode uma única instância: com duas, jogadores da mesma sala podem cair em processos diferentes.

### Com Nginx na frente

    location / {
      proxy_pass http://127.0.0.1:3000;
      proxy_http_version 1.1;
      proxy_set_header Upgrade $http_upgrade;
      proxy_set_header Connection "upgrade";
      proxy_set_header Host $host;
      proxy_read_timeout 120s;
    }

Use HTTPS. O jogo troca sozinho para a conexão segura (wss).

## Arquivos

- `server.js`: servidor. Os limites ficam no começo (10 por sala, 200 salas, 30 envios por segundo).
- Arquivos `.br` em `public`: cópias comprimidas, que deixam o jogo abrir mais rápido. Se você editar um arquivo, o servidor percebe e entrega a versão nova sem compressão.
- `public/index.html`: o jogo.
- `public/net.js`: conexão do modo online.
- `public/som.js`: todos os sons e a música, gerados por código (sem arquivos de áudio).
- `public/partida.js`: regras do modo Bomba (tempos, preços, recompensas, vitórias, local da bomba e nascimentos). O servidor e o jogo usam este mesmo arquivo; depois de mudar, reinicie o servidor.
- `public/corrida.js`, `public/truco.js`, `public/domino.js`, `public/mata.js`, `public/golzinho.js`, `public/boxe.js`, `public/sinuca.js`, `public/pipa.js`, `public/praca.js`: modo Corrida (traçado da pista, bots, 15 s de espera, 8 corredores no máximo, mínimo de 4 contando os bots). O servidor e o jogo usam este mesmo arquivo; depois de mudar, reinicie o servidor.
- Mapas: a segunda letra do código da sala diz o mapa (`S` = Praça Sant'Ana, qualquer outra = Praça Santa Isabel). Local da bomba e nascimentos de cada mapa ficam em `partida.js` (LUGARES) e as pistas em `corrida.js`.
- Os outros `.js` em `public`: personagens e a biblioteca 3D.

Se mudar o limite de jogadores, troque em dois lugares: `MAX_POR_SALA` no `server.js` e `MAX` no `public/net.js`.

## Atualizar um servidor que já está no ar

Copie estes arquivos por cima dos antigos, faça o commit e o push. No Render, o novo deploy começa sozinho.

## Bom saber

- No modo Bomba o servidor controla vida, dinheiro, compras, tempo e placar, mas acredita nos acertos e na posição que cada jogador informa. Na sala livre ele só repassa o que cada um envia. Está bom para jogar entre amigos. Para abrir ao público, o próximo passo é o servidor calcular tiros, vida e dinheiro, senão dá para trapacear.
- Nada é salvo: ao reiniciar o servidor, as salas somem.
- Quem tiver o endereço consegue abrir o jogo e ver os personagens.
