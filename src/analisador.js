// Reconhece sinais no texto do servidor. As regras e os próximos passos são públicos.
const TrilhaLog = (() => {
  "use strict";

  const regras = [
    {
      id: "dados-jogador", titulo: "Falha ao carregar dados de jogador", tipo: "erro",
      padrao: /\b(?:invalid player data|failed to (?:load|read) player data)\b|\bmultiplayer\.disconnect\.invalid_player_data\b/i,
      passo: "Veja a primeira exceção no mesmo horário da desconexão. Compare as versões dos mods de antes e depois em uma cópia do mundo, preservando o playerdata original."
    },
    {
      id: "registros", titulo: "Registros de mods incompatíveis", tipo: "erro",
      padrao: /\b(?:failed to synchronize registry data|mismatched (?:mod channel list|registries)|failed to load registries|missing (?:mandatory )?dependencies)\b/i,
      passo: "Compare as versões dos mods e do carregador no cliente e no servidor. Confira as dependências citadas no trecho original."
    },
    {
      id: "memoria", titulo: "Memória esgotada na JVM", tipo: "erro",
      padrao: /\b(?:java\.lang\.)?OutOfMemoryError\b/i,
      passo: "Leia o detalhe que vem depois de OutOfMemoryError e confira a memória disponível na hospedagem e os limites configurados para o Java."
    },
    {
      id: "tick", titulo: "Atraso nos ticks do servidor", tipo: "aviso",
      padrao: /\bcan[’']t keep up!.*\b(?:ticks behind|server overloaded)\b/i,
      passo: "Cruze o horário do atraso com backups, geração de chunks e entrada de jogadores. Compare com outro período de carga semelhante."
    },
    {
      id: "porta", titulo: "Porta do servidor indisponível", tipo: "erro",
      padrao: /\bfailed to bind to port\b|\bjava\.net\.BindException:\s*Address already in use\b/i,
      passo: "Confira server-port e se outra instância do servidor já usa a mesma porta."
    }
  ];
  const outros = {
    erro: {id: "erro-geral", titulo: "Outros erros registrados", tipo: "erro", passo: "Revise as linhas indicadas e as exceções que as acompanham. Este grupo pode reunir problemas diferentes."},
    aviso: {id: "aviso-geral", titulo: "Outros avisos registrados", tipo: "aviso", passo: "Leia as mensagens indicadas e confira se voltam a aparecer quando o problema acontece."}
  };
  const cabecalho = /^\[(?:[^\]\n]{0,32} )?\d{2}:\d{2}:\d{2}(?:[.,]\d+)?\]\s*\[[^\]\n]+\/(TRACE|DEBUG|INFO|WARN|ERROR|FATAL)\]\s*(?:\[[^\]\n]*\]\s*)*:\s*(.*)$/i;
  const bukkit = /^\[\d{2}:\d{2}:\d{2}\s+(TRACE|DEBUG|INFO|WARN|ERROR|FATAL)\]\s*:\s*(.*)$/i;
  const excecao = /^\s*(?:Caused by:\s*|Suppressed:\s*|Exception in thread "[^"]+"\s*|(?:[\w$]+\.)+[\w$]*(?:Error|Exception)\b)/;
  const chat = /^(?:\[Not Secure\]\s*)?(?:<[^>]{1,64}>|\[CHAT\]|\[Async Chat Thread)/i;
  const ansi = /\x1b\[[0-9;]*m/g;
  const limite = 8 * 1024 * 1024;
  const exemplo = [
    "[18:04:00] [Server thread/INFO]: Starting minecraft server version 1.20.1",
    "[18:04:07] [Server thread/INFO]: Done (6.310s)! For help, type \"help\"",
    "[18:05:10] [Server thread/WARN]: Can't keep up! Is the server overloaded? Running 2400ms or 48 ticks behind",
    "[18:06:12] [Server thread/ERROR]: Failed to load player data",
    "java.lang.IllegalStateException: Invalid player data",
    "    at example.fixture.PlayerReader.read(PlayerReader.java:42)",
    "[18:06:30] [Server thread/INFO]: Demo lost connection: Invalid player data",
    "[18:07:00] [Server thread/INFO]: Saving the game"
  ].join("\n");

  function analisar(texto) {
    const grupos = new Map();
    let atual = null;
    let linhas = 0;
    let sinalizados = 0;

    function verificar(mensagem, numero) {
      for (const regra of regras) {
        if (!atual.sinais.has(regra.id) && regra.padrao.test(mensagem)) {
          atual.sinais.set(regra.id, {regra, numero, trecho: mensagem.slice(0, 280)});
        }
      }
    }

    function fechar() {
      if (!atual || atual.ignorar) return;
      if (!atual.sinais.size) {
        const tipo = {WARN: "aviso", ERROR: "erro", FATAL: "erro"}[atual.nivel];
        if (!tipo) return;
        const regra = outros[tipo];
        atual.sinais.set(regra.id, {regra, numero: atual.inicio, trecho: atual.resumo});
      }
      sinalizados++;
      for (const {regra, numero, trecho} of atual.sinais.values()) {
        if (!grupos.has(regra.id)) {
          const {id, titulo, tipo, passo} = regra;
          grupos.set(id, {id, titulo, tipo, passo, ocorrencias: 0, amostras: []});
        }
        const grupo = grupos.get(regra.id);
        grupo.ocorrencias++;
        if (grupo.amostras.length < 3) grupo.amostras.push({numero, trecho});
      }
    }

    // Percorre o texto sem alocar uma lista com todas as linhas.
    for (let inicio = 0; inicio < texto.length;) {
      const quebra = texto.indexOf("\n", inicio);
      const fim = quebra < 0 ? texto.length : quebra;
      const linha = texto.slice(inicio, fim).replace(/\r$/, "").replace(ansi, "");
      inicio = fim + 1;
      linhas++;
      const campos = cabecalho.exec(linha) || bukkit.exec(linha);
      if (campos) {
        fechar();
        const mensagem = campos[2];
        atual = {nivel: campos[1].toUpperCase(), inicio: linhas, resumo: mensagem.slice(0, 280), sinais: new Map(), ignorar: chat.test(mensagem)};
        if (!atual.ignorar) verificar(mensagem, linhas);
      } else if (excecao.test(linha)) {
        if (!atual) atual = {nivel: "ERROR", inicio: linhas, resumo: linha.slice(0, 280), sinais: new Map(), ignorar: false};
        if (!atual.ignorar) verificar(linha, linhas);
      }
    }
    fechar();
    const ordenados = [...grupos.values()].sort((a, b) =>
      (a.tipo === "erro" ? 0 : 1) - (b.tipo === "erro" ? 0 : 1) ||
      b.ocorrencias - a.ocorrencias || a.amostras[0].numero - b.amostras[0].numero
    );
    return {linhas, sinalizados, grupos: ordenados};
  }

  function resumir(resultado) {
    const partes = ["TrilhaLog | Resumo de triagem", "", "Linhas lidas: " + resultado.linhas,
      "Registros sinalizados: " + resultado.sinalizados, ""];
    if (!resultado.grupos.length) partes.push("Nenhum sinal reconhecido.");
    for (const grupo of resultado.grupos) {
      partes.push(grupo.titulo + " — " + grupo.ocorrencias + " registro(s)",
        "Linhas de exemplo: " + grupo.amostras.map(a => a.numero).join(", "), grupo.passo, "");
    }
    return partes.join("\n").trim() + "\n";
  }

  return {analisar, resumir, exemplo, limite};
})();

if (typeof module !== "undefined" && module.exports) module.exports = TrilhaLog;
