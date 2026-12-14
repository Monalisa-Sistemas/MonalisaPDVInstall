# Monalisa PDV em 3D

Demonstração independente do caixa tradicional e do self-checkout. Não acessa o banco do caixa, não aciona equipamentos e não transmite vendas. Todos os valores são exemplos.

## Execução local

Na pasta `_src`, use Node 26, npm e Chrome instalado. Rode `npm ci` e `npm run dev`. Abra a URL local exibida pelo Vite. Para validar, rode `npm run build` e `npm test`. O Playwright abre o Chrome instalado e usa um servidor local na porta 3193.

## Navegação

- Alterne os modelos no topo. Role a página, use as setas horizontais ou escolha uma etapa no rodapé.
- Arraste para girar o equipamento. Na leitura, deslize a lata. Para pagar, selecione Crédito TEF no PDV ou Crédito no self antes de aproximar o cartão. A maquininha permanece em espera até essa escolha.
- No carrinho, combine promoção, desconto e acréscimo. O total simulado acompanha a maquininha e o cupom. Voltar ao início ou trocar de modelo reinicia a simulação.
- Use **Ampliar tela** para ver a captura do Flutter. No diálogo, use **Ampliar** e **Ajustar** ou clique na imagem. Escape fecha a visualização. **Conferir cupom** abre o detalhamento simulado.
- Sem WebGL, a navegação continua com as capturas e os botões. A preferência do sistema por movimento reduzido troca os enquadramentos sem interpolação.

## Conteúdo

As 20 imagens em `public/screens` vêm dos widgets Flutter em ambiente de teste, com dados sintéticos. As referências são os testes de venda `pdv_command_dock_test.dart`, finalização `pagamento_shell_visual_test.dart` e autoatendimento `self_checkout_page_fullscreen_qa_test.dart`, com variações temporárias das fixtures. As sete variações do carrinho tradicional usam os bits 1, 2 e 4 para promoção, desconto e acréscimo. No autoatendimento, a simulação de ajustes é externa à captura. As imagens das telas de pagamento e conclusão também representam os exemplos originais. O papel e o visor da maquininha são gerados na página.

Modelos de bancada em GLB gerados com Blender, totem e lata modelados com Three.js. Identidade visual derivada de `assets/images/logo_monalisa.png`. Fontes locais com licenças em `public/licenses`. A lata é uma representação ilustrativa do produto. O comprovante não tem valor fiscal.


## Dois percursos de loja

`loja.html` usa 16 pontos de rolagem por modelo. A câmera avança pela fachada, venda, estoque e escritório no atendimento tradicional. O percurso `#self` começa no totem, separa os componentes e mostra a compra do cliente, o pagamento e a equipe. Na ampliação da interface, continue rolando ou use o botão inferior. A página `index.html` mantém o percurso curto com ajuste de preços e cupom.

O carrinho do caixa começa com cinco linhas. A leitura inclui a lata como sexta. O autoatendimento mostra primeiro o arroz, depois o feijão, e avança até nove linhas antes de incluir a décima. As imagens são capturas de widgets Flutter. Os dados da maquete, a redução de 24 para 23 latas e a reposição planejada de 10 unidades (meta de 33) são ilustrativos. A cena não consulta serviços de loja.

Os testes compilam e servem o resultado em `../demo` com Vite Preview na porta 3193. Essa pasta e a entrada `../index.html` são geradas e substituídas no build. Evite editar os arquivos gerados à mão. Para conferir o caminho completo, sirva a raiz do repositório via HTTP e abra `/demo/loja.html`.

Na apresentação, toque em crédito ou continue rolando para simular a seleção e avançar. Os totais e a seleção na tela de pagamento e as linhas intermediárias do carrinho são camadas simuladas sobre as capturas Flutter. A demonstração não executa transações.
