## Recarga e rolagem após a otimização da abertura

Chrome local, uma recarga por cenário, em 14/12/2026. Os tempos em ms medem o maior intervalo entre callbacks de animação nos primeiros 950 ms após o sinal de prontidão da página. O relógio do 3D passou a começar depois do preparo gráfico da fachada. Para distinguir a espera inicial da pausa após a abertura, a última coluna também registra o tempo desde o F5 até esse sinal na nova versão.

| Percurso | Janela | Intervalo anterior | Intervalo atual | Prontidão 3D após F5 |
|---|---|---:|---:|---:|
| Tradicional | 1366 × 768 | 566 | 50 | 602 |
| Self | 1366 × 768 | 550 | 83 | 568 |
| Tradicional | 390 × 844 | 433 | 50 | 484 |
| Self | 390 × 844 | 467 | 50 | 524 |

Na primeira abertura com o navegador frio no PC, o conteúdo inicial apareceu em 192 ms e o 3D ficou pronto em 1.671 ms. Os recursos iniciados até a abertura somaram 1,91 MB no PC e 1,72 MB na janela móvel com DPR 3. Equipamentos e telas da segunda parte carregam depois. Medidas no PC com emulação de celular, sujeitas à variação de cache e de GPU.

Com 16 impulsos de 3.000 pixels por sentido, a ida e a volta passaram por todos os 16 capítulos em cada percurso, em 12,15 a 12,22 segundos por sentido. Um teste adicional segurou a resposta do modelo do caixa, navegou até o último capítulo com movimento reduzido, voltou à abertura e repetiu a navegação. A chegada do modelo concluiu a compra sem novo gesto.

Para reproduzir com a prévia compilada em localhost na porta 3210, rode separadamente 'node tests/startup.mjs', 'node tests/fling.mjs' e 'node tests/early-scroll.mjs' dentro de _v3.
