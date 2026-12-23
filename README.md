# jeanfelipecr-DS.github.io

Site de **Jean Felipe Carneiro**: Consultoria de Dados · Fundação dos Dados.

🔗 **No ar:** https://jeanfelipecr-ds.github.io

Site estático (HTML, CSS e JS, sem build), com 24 páginas: início, serviços, diagnóstico, projetos (4 demonstrações), sobre, conteúdos (4 análises curtas e 8 guias), contato e privacidade. O diagnóstico guiado roda no navegador e abre o WhatsApp com o resumo pronto; nada é guardado.

## De onde veio

O site foi criado pelo **Lucas** em outubro de 2026 e publicado em `jeanfelipe.marketingcore.com.br`. Em 21/12/2026 foi replicado aqui igual ao original, com três ajustes de hospedagem e nenhum de texto ou visual:

1. sem o beacon do Cloudflare Web Analytics, que pertence à hospedagem de lá;
2. sem o `<meta name="robots" content="noindex,follow">`, para o site aparecer no Google;
3. `og:image` com o endereço completo, para a prévia de link funcionar.

O portfólio anterior (página única bilíngue, out/2026) está no histórico do git, no commit `435dc9f`.

## Home na identidade nova (23/12/2026)

A página inicial está na identidade nova (logotipo "jeanfelipe" com o dado no pingo, Tinta e Papel, cantos redondos), com as animações da versão anterior refeitas nela e mais leves: carregamento uma vez por visita, abertura comandada pela rolagem, rolagem suave (Lenis) e animações que pausam fora da tela.

Ela é gerada pelo repositório da marca (`jean-felipe-marca`, `_fonte/lp.py --site`), que escreve `index.html`, `assets/fontes/` (Plus Jakarta Sans e JetBrains Mono, licença OFL, só com os caracteres usados), `assets/brand/favicon-jf.svg` e `assets/brand/og-jean-felipe.jpg`. Para mudar a home, edite o gerador e rode de novo. As outras páginas seguem na identidade anterior por enquanto.

## Outras pastas

- `marca/`: kit da marca (logos, símbolos, `tokens.css`), gerado por `marca/_fonte/gerar_marca.py`. Para mudar a marca, edite o gerador e rode de novo.

> Todo trabalho de cliente mostrado aqui usa dados fictícios. Sem nomes, números ou credenciais reais.
