# MonalisaPDVInstall

Visita 3D ao Monalisa PDV e download do instalador para Windows.

## Página (GitHub Pages)

**https://monalisa-sistemas.github.io/MonalisaPDVInstall/**

Clique em **Baixar PDV** no topo para obter o instalador da versão estável mais recente. O [guia de instalação](demo/instalar.html) mantém as instruções para o suporte.

O link **Ver notas da versão** abre as notas da mesma release estável.

## Link direto do instalador

https://github.com/Monalisa-Sistemas/MonalisaReleases/releases/latest/download/monalisapdv_install.exe

## Atualização automática do download

Cada nova versão oficial de [MonalisaPdv](https://github.com/Monalisa-Sistemas/MonalisaPdv) publica, na mesma release em [MonalisaReleases](https://github.com/Monalisa-Sistemas/MonalisaReleases/releases), o ZIP de atualização e o arquivo `monalisapdv_install.exe` da mesma versão.

O instalador WPF personalizado é preparado a partir do pacote dessa versão pelo fluxo de publicação do PDV, tanto na publicação local quanto no workflow `release-windows.yml`. Ao publicar a nova release como **Latest**, o endereço acima passa a baixar o novo instalador sem editar esta página. A antiga tag `pdv_installer` não é utilizada pelo site.

O EXE já contém o sistema e os componentes de instalação. Depois do download, não precisa abrir o antigo Monalisa Downloader. O assistente identifica instalação ou atualização, permite conferir destino e componentes e solicita a autorização do Windows para instalar. Ao concluir, o suporte abre o PDV pelo atalho ou pelo menu Iniciar; o aplicativo não inicia automaticamente.

Este repositório contém a página, suas instruções e uma demonstração independente. O código do instalador e seu processo de geração permanecem no repositório `MonalisaPdv`.


## Visita 3D ao Monalisa PDV

A página inicial abre a loja em 3D. Escolha o atendimento tradicional ou o [self-checkout](demo/loja.html#self). Os links antigos da demonstração curta redirecionam para a visita completa. A página de instalação mantém seus links de download e não carrega a cena 3D.

O GitHub Pages serve arquivos estáticos a partir da raiz. A versão atual usa [o projeto Vite em _v3](_v3/README.md). Execute `npm ci` e `npm run build:pages` nessa pasta para atualizar `index.html` e `demo/v3/`. O comando `npm run build` prepara a prévia offline em `preview-v3/`. O projeto anterior permanece em `_src/`. Para retornar à V2, reverta o merge da V3 em uma branch e valide novamente os links de instalação. Os links relativos preservam o prefixo do repositório no Pages.
