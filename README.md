# TrilhaLog

TrilhaLog lê o `latest.log` de um servidor Minecraft Java e mostra onde começar a investigar uma falha. É uma ferramenta de triagem em português, feita para quem administra servidores com mods.

## Experimente em um minuto

1. Baixe o repositório, extraia os arquivos e abra `index.html` em um navegador moderno.
2. Clique em **Testar com exemplo**. O log fictício contém oito linhas. O resultado mostra dois registros relacionados a dados de jogador e um atraso de ticks.
3. Expanda **Ver linhas de exemplo**. A primeira falha de dados aponta para a linha 4. A exceção na linha 5 faz parte do mesmo registro.
4. Para investigar seu servidor, clique em **Escolher arquivo** ou abra **Colar um trecho do log**. O botão **Baixar resumo .txt** gera um relatório que pode ser anexado a um pedido de ajuda.

O analisador roda no navegador, inclusive offline. O resumo exporta contagens, categorias, números de linha e sugestões fixas. Nomes de arquivo e trechos originais ficam fora do resumo.

## O que ele procura

| Sinal | Exemplo encontrado em um log | O que conferir |
| --- | --- | --- |
| Dados de jogador | `Invalid player data` | A exceção próxima à desconexão e os mods alterados |
| Registros ou dependências | `Failed to synchronize registry data` | Versões de mods e dependências no cliente e no servidor |
| Memória da JVM | `OutOfMemoryError` | Detalhe da exceção e limites do processo Java |
| Atraso nos ticks | `Can't keep up!` com atraso expresso na mensagem | Atividades do servidor naquele horário |
| Porta indisponível | `FAILED TO BIND TO PORT` | Porta configurada e outras instâncias em execução |

O leitor aceita `.log` e `.txt` em UTF-8 de até 8 MiB. Reconhece cabeçalhos usuais do Minecraft Java, Forge e Bukkit, além de exceções Java em linhas seguintes. Arquivos `.gz` precisam ser extraídos primeiro. Idiomas e formatos personalizados podem exigir novas regras.

Um registro começa em um cabeçalho. Exceções encadeadas pertencem ao mesmo registro. Se dois sintomas diferentes aparecem juntos, cada um recebe uma ocorrência e o total de registros aumenta uma vez. Avisos e erros sem regra própria formam grupos genéricos. A tela mostra até três amostras por grupo.

A mensagem de dados inválidos, sozinha, não identifica qual mod causou a falha. Consulte o stack trace original e reproduza o problema em uma cópia do mundo antes de mexer nos arquivos dos jogadores.

## Desenvolvimento

O navegador executa HTML, CSS e JavaScript sem serviços externos. Para os testes e o empacotador, use Node.js 22 ou superior. Os comandos abaixo funcionam a partir da raiz do repositório, sem instalar pacotes.

```sh
node --test
node scripts/portatil.cjs
```

O segundo comando gera `TrilhaLog.html`, uma edição de arquivo único que pode ser aberta em outro dispositivo. Para usar o GitHub Pages, configure a publicação da raiz da branch que contém `index.html`.

As regras ficam em `src/analisador.js`; a interface e a exportação, em `src/interface.js`. O fluxo do GitHub Actions executa os testes e o empacotamento a cada push e pull request.

## Contribuições

Encontrou outro formato de log? Abra uma issue com o carregador, sua versão, duas ou três linhas fictícias que reproduzam o formato e o resultado esperado. Para contribuir com uma regra, inclua um teste em `test/` que demonstre quando ela deve disparar.

## Licença

MIT. O texto completo está em [LICENSE](LICENSE).
