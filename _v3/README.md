# Monalisa PDV V3 · A vida por trás de cada venda

O site e a prévia offline compartilham as duas histórias da venda. A V2 anterior está no commit 1311f09. O código e as capturas de desenvolvimento permanecem separados da pasta pública.

## GitHub Pages

Em _v3, instale as dependências com `npm ci` e execute `npm run build:pages`. Versione a entrada da raiz, o redirecionamento em demo/loja.html e o conteúdo de demo/v3 junto das fontes alteradas. A compilação para Pages aponta o botão de download direto para a última versão estável. A compilação offline exibe um aviso de conexão.

Execute `node tests/pages.mjs` antes de publicar para conferir a base de recursos com o prefixo do projeto. Use `node tests/pages.mjs --live` após a publicação. Na raiz, `?self` e o favorito antigo `#self` abrem o autoatendimento. O link `#como-instalar` leva ao guia. Para retornar à V2, reverta o merge da V3 em uma branch de correção e confira os links antes de fazer o merge.

## Ver a prévia

No Windows, extraia o pacote completo, abra **Abrir demonstração.cmd** e mantenha o servidor aberto. O programa exibe as URLs e um QR por endereço de rede privada. Se o Windows perguntar, use apenas a rede particular de confiança. Para parar, use **Encerrar demonstração.cmd**. Se precisar reiniciar após uma nova compilação, encerre primeiro. O servidor limita o conteúdo da rede aos caminhos do manifesto compilado. O instalador Windows do PDV exige internet e só é solicitado ao seguir o link externo.

Arraste horizontalmente para mudar o ângulo, use dois cliques para recentralizar e role verticalmente ou use as setas, Page Up, Page Down, Home e End. No close do Monstruoso, arraste horizontalmente. No caixa, arraste a lata para a direita ou clique. Use o seletor no topo para trocar entre PDV tradicional e self-checkout. A tela de resumo da venda tradicional é ampliável. A tecla de crédito da tela aceita toque e a rolagem também permite avançar sem selecionar manualmente. Feche com Esc. O som começa desligado. Para verificar o modo de imagens, use o parâmetro `?fallback=1`.

### Ritmo da visita

No rodapé, selecione **Automático** (ícone ▶ no celular) para acompanhar o percurso. A câmera vai até cada parada e aguarda de 3,1 a 5 segundos conforme o tamanho da legenda. A última cena permanece na tela. Selecione ▶ outra vez para rever o mesmo percurso.

Use **Pausar** ou Esc para parar a câmera. A rolagem, a interação com a cena, a navegação manual, a abertura dos diálogos ou a saída da aba interrompem o automático. Para continuar, selecione ▶. O controle aceita Tab e Enter ou Espaço. Com movimento reduzido, a reprodução mantém o tempo de leitura e troca diretamente entre as paradas.

Uma rolagem rápida de ponta a ponta leva cerca de 24 segundos nos dois sentidos com animações ativas. O gesto determina o destino e a câmera suaviza a saída e a chegada. Inverta a rolagem para voltar a partir da posição visível.

## Reproduzir

Na pasta _v3, com Node 26.14.0 e Chrome instalados para desenvolvimento, use os comandos abaixo. O npm ci requer acesso aos pacotes ou um cache local. O ZIP pronto já inclui o ambiente necessário para o visitante.

```powershell
npm ci
npm run dev
```

Em outro terminal, para atualizar as imagens, compilar e capturar com o servidor de desenvolvimento ativo

```powershell
$env:URL='http://127.0.0.1:3220/'
$env:CAPTURAS="$PWD/recordings"
$env:OUT="$PWD/recordings/avaliacao"
node tools/media.mjs --posters
node tools/media.mjs --self --posters
node tests/settlement.mjs
node tests/opening.mjs
node tests/depth.mjs
node tests/early-scroll.mjs
node tests/mobile.mjs
node tests/autoplay.mjs
npm run build
node tests/baseline.mjs
npm test
node tests/orbit.mjs
node tests/clearance.mjs
node tests/grasp.mjs
node tests/fling.mjs
node tests/bag.mjs
node tools/media.mjs
node tools/media.mjs --self
node tools/report.mjs
node tools/test-package.mjs
node tools/package.mjs --capturas "$env:OUT" --zip
```

O comando `npm run build` recria a pasta preview-v3. Para medir transferência no servidor final, defina URL para a porta do pacote já iniciado e repita a verificação. O filme é uma amostragem determinística em 24 quadros/s dos enquadramentos do navegador, com áudio gerado pelo mesmo código Web Audio da prévia. Para desempenho em tempo real use os testes, que registram quadros durante a rolagem. A opção de inspeção `?review` permite posicionamento exato com `review.jump(0)` até `review.jump(10)` no caixa tradicional e `review.jump(14)` em `?review&self`.

## Modelos e composição

- O mundo usa metros, Y vertical, entrada em Z zero, eixo de circulação apontando para −Z. A porta tem dois painéis móveis. O estúdio do caixa mantém as proporções dos GLBs originais, com mudança de escala no plano isolado do produto.
- Em tools/front.py o Blender 5.3 gera o letreiro editável. Use uma pasta de arte externa ao build. O comando abaixo sobrescreve apenas a cópia de trabalho do letreiro no diretório de arte escolhido.
- src/parts.js reúne materiais, instâncias, superfícies e sombras de contato. src/facade.js e src/market.js constroem a fachada, urbanização, corredores, vegetação e geladeiras com semente fixa. O atlas procedural contém 30 estampas. Há famílias de latas, garrafas, caixas, pacotes, frutas e modelos simples de exposição. Algumas embalagens ainda compartilham silhuetas.
- Os cinco corpos em `tools/characters.py` usam retratos de `tools/heads.py`. O Blender produz versões de menor detalhe com `tools/figurantes.py` e a prancha em poses com `tools/people-studio.py`. Dois personagens caminham com esqueleto. A mão do produto é gerada em `tools/grip.py`, incluindo unhas que acompanham a forma da pegada. O braço usa cinemática inversa em `src/grip.js`.
- Execute `node tools/can-export.mjs` com o Vite aberto e OUT apontando à pasta de arte para reconstruir a referência hero.glb. Os scripts `monstruoso.py` e `hand-studio.py` usam essa referência, o segundo também requer Mao.blend. A arte do Monstruoso é compartilhada por duas malhas com níveis distintos de detalhe. As bebidas da gôndola usam instâncias, as demais embalagens usam os oito perfis e um modelo distante de `products.py`.
- src/checkout.js posiciona monitor, impressora, leitor, teclado, pinpad e sacola. Os geradores Blender station.py, thermal.py, pinpad.py e groceries.py fornecem os conjuntos do caixa. As referências originais da V2 ficam em _src/public. Os arquivos na V3 usam Meshopt. Fontes, marca e telas fictícias do Flutter são cópias locais. Não há comunicação com o aplicativo, TEF, ERP ou banco.
- src/main.js controla a rolagem nativa com ScrollTrigger, a chegada do texto por GSAP, a velocidade, as ações de teclado e toque, e os sons sintéticos. Os dois percursos começam na fachada, atravessam a loja e acompanham o mesmo Monstruoso. A leitura acontece em 3,93 no PDV e 7,945 no self. O resumo usa os ajustes já registrados na captura final.
- O renderizador WebGL compartilhado usa iluminação de ambiente com PMREM, sombras de contato e mapa de sombra reutilizado. A resolução baixa se o tempo de quadro piorar. A fachada mantém a brisa em cadência reduzida. As cenas estáticas e a aba oculta dispensam a atualização contínua.

```powershell
$arte="$HOME/Documents/Monalisa-V3-Arte"
$blender='C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
& $blender -b --factory-startup --python-exit-code 1 -P tools/front.py -- $arte
& $blender -b "$arte/Letreiro.blend" -P tools/sign.py -- "$arte/Letreiro.png"
node_modules/.bin/gltf-transform.cmd meshopt "$arte/front.glb" public/front.glb
```

## Modelagem da compra

O arquivo `anatomy.py` define o pescoço e as transições de mandíbula em conjunto com `heads.py`. Os lábios recebem cor na própria malha. A redução de polígonos no elenco secundário usa `figurantes.py`. Gere os retratos antes de `cashier.py`, que também utiliza os geradores de `characters.py`. Use o mesmo comando Blender do letreiro e compacte as saídas heads.glb, figurantes.glb e cashier.glb com Meshopt. O teste visual `node tools/portraits.mjs` usa o arquivo GLB final no Vite e grava em OUT. No balcão, `cashier.js` controla braços e mãos do operador ou da cliente.

O totem é gerado por `totem.py`. A montagem em `totem.js` e a câmera em `self.js` trabalham com coordenadas locais. As formas de pagamento, o cartão e os cupons são controlados por `settlement.js` com tempo relativo ao resumo, nas posições 5 e 9. O recibo é demonstrativo. As imagens WebP de contingência cobrem as duas orientações e os dois percursos.

## Continuidade e câmera

Os 16 capítulos de cada percurso são paradas narrativas. As posições fracionárias na linha do tempo permitem navegar para uma ação sem perder a transição de entrada. Abertura, loja e escolha da lata são comuns aos dois percursos. Os figurantes usam uma malha fixa ao longo do corredor para não trocar de aparência durante a aproximação.

No self, os nove primeiros itens já estão registrados na tela e organizados nas duas sacolas. A cliente começa junto ao leitor com a lata na mão, passa o código, dá um passo lateral e solta a lata na abertura da segunda sacola. O movimento da câmera segue pelo lado livre do equipamento. A pulseira e a pele adjacente usam anéis da mesma malha. O PDV tem o operador na leitura e o pinpad orientado para a cliente. Nos dois casos a mão direita da cliente aproxima o cartão depois da escolha do crédito. A pose Relaxar do Blender recolhe o polegar quando a mão fica livre. A dobra do cotovelo e o alinhamento do pulso são calculados a cada pose.

Com o Vite na porta 3220, `node tests/depth.mjs` mede a separação da placa do Hortifrúti em relação ao suporte na ida e na volta, em 1366 × 768 e 393 × 852. Também procura sobreposições nas luminárias, na calçada e nos batentes das portas e verifica se a câmera corta os carros ou o cliente na entrada ao girar a vista. No autoatendimento, confere o encontro do rodapé com a faixa de luz e a folga da tampa da embalagem de leite.

O teste `grasp.mjs` usa o Vite na porta 3220 para medir a distância da mão à parede da lata, as dimensões do braço e a folga em relação ao tronco na pose do self. O teste `fling.mjs` usa a prévia na porta 3210 ou a URL configurada em `URL` para verificar rajadas de rolagem, os 16 capítulos, o tempo de viagem e a inversão de sentido.

Com o Vite na porta 3220, `node tests/clearance.mjs` percorre o atendimento nos dois modos em 1366 × 768 e 390 × 844. São cinco combinações de giro e inclinação em cada posição. O teste usa raios no centro e em quatro regiões periféricas para encontrar superfícies próximas à câmera e verifica a linha de visão da lata durante o manuseio. A mão que segura a lata pode cobrir o rótulo. O teste também compara os vértices do antebraço e da mão com o volume de segurança das sacolas durante a entrega. A prova amostra malhas visíveis sem instanciamento e não substitui a revisão das articulações em movimento.

Com o Vite em execução, `node tests/mobile.mjs` verifica os dois percursos em retrato a 393 × 852, 393 × 700 com área segura simulada e 320 × 568. O teste projeta os vértices da lata entre as abas e a legenda, confere o tamanho dos títulos e mede a resolução do canvas durante a rolagem e em repouso. O WebGL usa resolução adaptativa em movimento e pode chegar a 3× nos quadros estáticos em retrato, respeitando o limite de 3,65 milhões de pixels.

## Após a avaliação

1. Revisar luz, detalhe, enquadramentos e ritmo no PC e em um celular físico. A direção de arte do piloto orienta a continuação.
2. Expandir a vista técnica do PDV, a demonstração dos ajustes e os ambientes de estoque e planejamento. A baixa prevista é de 24 para 23 unidades, com reposição ilustrativa de dez.
3. Expandir o atendimento a vários clientes no setor de autoatendimento.
4. Completar os seis papéis e suas animações esqueléticas, luz pré-calculada, compressão KTX2 e descarregamento entre percursos. Validar memória e cadência nos dispositivos disponíveis.
