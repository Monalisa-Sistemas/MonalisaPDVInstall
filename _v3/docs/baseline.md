# Avaliação offline de 14/12/2026

## Dois percursos até a impressão

Na revisão de câmera, a suíte percorreu 9 resoluções por modo no Chrome do PC. O self usa 16 paradas narrativas, assim como o PDV. As janelas móveis usam emulação. A correção final da estampa do leite e da posição do pão foi revista em 1366 × 768, 390 × 844 e 860 × 525. A malha do caixa foi verificada em 6.100 configurações de câmera com cinco raios de proximidade por configuração e uma linha de visão adicional durante o manuseio da lata.

| Percurso | Janela | Ida | Volta | Mediana do quadro | P95 | Abertura |
|---|---|---:|---:|---:|---:|---:|
| PDV | 1366 × 768 | 9,67 s | 9,61 s | 16,7 ms | 16,9 ms | 3,22 MB |
| PDV | 390 × 844 | 9,63 s | 9,62 s | 16,7 ms | 16,8 ms | 3,02 MB |
| Self | 1366 × 768 | 11,71 s | 11,29 s | 16,7 ms | 17,4 ms | 2,88 MB |
| Self | 390 × 844 | 11,30 s | 11,28 s | 16,7 ms | 17,0 ms | 2,68 MB |

A abertura do PDV ultrapassa a meta decimal de 3 MB. A fachada móvel chega a 269.254 triângulos, acima da meta de 250 mil. O pico de chamadas em 390 × 844 foi de 86. Confirmar a fluidez em celular físico antes da publicação.

## Piloto anterior

A V2 em 1311f09 transferiu 4.046.139 bytes na abertura local. Os dois percursos da V3 foram medidos no Chrome com Intel Iris Xe antes dos últimos ajustes de câmera, modelagem e ritmo. Os tempos da tabela são a referência anterior ao novo limite de velocidade. O relatório inclui a primeira pintura com conteúdo, que pode incluir apenas texto.

| Percurso e janela | Ida | Volta | Mediana | P95 | Pico de chamadas¹ | Triângulos¹ | Bytes iniciais |
|---|---:|---:|---:|---:|---:|---:|---:|
| Tradicional 1366 × 768 | 9,76 s | 9,63 s | 16,7 ms | 17,1 ms | 96 | 276.034 | 3.228.515 |
| Tradicional 390 × 844 | 9,64 s | 9,62 s | 16,6 ms | 16,9 ms | 86 | 269.254 | 3.035.527 |
| Self 1366 × 768 | 11,46 s | 11,28 s | 16,7 ms | 16,9 ms | 96 | 276.034 | 2.888.487 |
| Self 390 × 844 | 11,26 s | 11,28 s | 16,7 ms | 16,9 ms | 86 | 269.254 | 2.695.499 |

¹ Maiores valores dos enquadramentos amostrados por janela, incluindo transições. A mediana e o percentil 95 usam os intervalos de quadro no avanço. As duas janelas usam o hardware do mesmo PC. Falta medir o aparelho físico e a rede Wi-Fi externa ao PC.

O teste em nove resoluções também cobre toque, teclado, rotação, F5, inversão de rolagem, imagens alternativas, preço da lata, destaque da sexta linha e abertura ampliada. O teste de órbita confere arraste e som. O teste de pacote inclui extração em pasta temporária, segunda abertura, porta reserva, rejeição de arquivos ausentes do manifesto e encerramento. Os comandos de reprodução estão no README. O roteiro de captura é determinístico e o vídeo de 24 fps não é a medição de desempenho.
