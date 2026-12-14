# Monalisa PDV em 3D

Demonstração independente do caixa tradicional e do self-checkout. Não acessa o banco do caixa, não aciona equipamentos e não transmite vendas. Todos os valores são exemplos.

## Execução local

Na pasta `_src`, use Node 26, npm e Chrome instalado. Rode `npm ci` e `npm run dev`. Abra a URL local exibida pelo Vite. Para validar, rode `npm run build` e `npm test`. O Playwright abre o Chrome instalado e usa um servidor local na porta 3193.

## Navegação

Use a rolagem, o teclado ou as etapas do rodapé para percorrer a loja. Arraste para girar, clique em Crédito ou continue rolando. No fim, o botão abre a outra história. A marca no topo volta ao início.

As imagens vêm de testes dos widgets Flutter com dados fictícios. Os modelos de bancada foram gerados no Blender, e o totem e a lata foram modelados em Three.js. Licenças em `public/licenses`.

## Dois percursos de loja

`loja.html` usa 16 pontos de rolagem por modelo. A câmera avança pela fachada, venda, estoque e escritório no atendimento tradicional. O percurso `#self` começa no totem, separa os componentes e mostra a compra do cliente, o pagamento e a equipe. Na ampliação da interface, continue rolando ou use o botão inferior. O endereço antigo `demo/index.html` volta à raiz e mantém o modo escolhido.

O carrinho do caixa começa com cinco linhas. A leitura inclui a lata como sexta. O autoatendimento mostra primeiro o arroz, depois o feijão, e avança até nove linhas antes de incluir a décima. As imagens são capturas de widgets Flutter. Os dados da maquete, a redução de 24 para 23 latas e a reposição planejada de 10 unidades (meta de 33) são ilustrativos. A cena não consulta serviços de loja.

Os testes compilam e servem o resultado em `../demo` com Vite Preview na porta 3193. Essa pasta e a entrada `../index.html` são geradas e substituídas no build. Evite editar os arquivos gerados à mão. Para conferir o caminho completo, sirva a raiz do repositório via HTTP e abra `/demo/loja.html`.

Na apresentação, toque em crédito ou continue rolando para simular a seleção e avançar. Os totais e a seleção na tela de pagamento e as linhas intermediárias do carrinho são camadas simuladas sobre as capturas Flutter. A demonstração não executa transações.
