# ESALQ BR · Acervo aberto

Acervo público de PDFs, apresentações e outros materiais para [esalqbr.github.io](https://esalqbr.github.io/).

Para publicar pelo Git, coloque os materiais em `arquivos/` e envie o commit para `main`. O GitHub Actions gera o catálogo automaticamente, com os mais recentes primeiro. O painel local de publicação fica na pasta vizinha ao repositório.

Na configuração inicial do repositório, abra **Settings → Pages** e selecione **GitHub Actions** em **Source**. Depois, em **Actions**, execute **Publicar acervo** caso o primeiro push tenha ocorrido antes dessa configuração.

Para visualizar localmente, execute `python3 scripts/build.py dist` e depois `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`. A pasta de saída deve ser nova a cada geração.
