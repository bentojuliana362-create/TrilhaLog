const {test} = require("node:test");
const assert = require("node:assert/strict");
const {analisar, resumir, exemplo} = require("../src/analisador.js");

test("demonstração soma registros e combina sintomas de um mesmo evento", () => {
  const r = analisar(exemplo);
  assert.deepEqual([r.linhas, r.sinalizados], [8, 3]);
  assert.deepEqual(r.grupos.map(g => [g.id, g.ocorrencias]), [["dados-jogador", 2], ["tick", 1]]);
  assert.deepEqual(r.grupos[0].amostras.map(l => l.numero), [4, 7]);
});

test("Forge com data, milissegundos, logger e CRLF", () => {
  const r = analisar("[27Nov2026 16:15:32.123] [Server thread/ERROR] [mod/network]: Failed to synchronize registry data\r\n");
  assert.equal(r.grupos[0].id, "registros");
  assert.equal(r.linhas, 1);
});

test("causa encadeada aponta para a linha exata e substitui o erro genérico", () => {
  const r = analisar("[10:00:00] [Server thread/ERROR]: Encountered an unexpected exception\nCaused by: java.lang.OutOfMemoryError: Java heap space");
  assert.deepEqual(r.grupos.map(g => [g.id, g.amostras[0].numero]), [["memoria", 2]]);
});

test("um registro pode contribuir a duas categorias", () => {
  const r = analisar("[10:00:00] [Server thread/ERROR]: Failed to load player data\nCaused by: java.lang.OutOfMemoryError: Java heap space");
  assert.equal(r.sinalizados, 1);
  assert.equal(r.grupos.length, 2);
});

test("chat do jogador e mensagens informativas comuns ficam fora", () => {
  const r = analisar("[10:00:00 INFO]: [Not Secure] <Demo> Invalid player data\n[10:00:01 INFO]: [CHAT] java.lang.OutOfMemoryError\n[10:00:02 INFO]: Done");
  assert.equal(r.sinalizados, 0);
});

test("Bukkit, porta em uso e códigos de cor", () => {
  const r = analisar("\x1b[31m[12:33:00 WARN]: **** FAILED TO BIND TO PORT!\x1b[0m");
  assert.equal(r.grupos[0].id, "porta");
});

test("avisos e erros desconhecidos preservam o nível", () => {
  const r = analisar("[00:00:00 WARN]: A\n[00:00:01 FATAL]: B\n[00:00:02 ERROR]: C");
  assert.deepEqual(r.grupos.map(g => [g.id, g.ocorrencias]), [["erro-geral", 2], ["aviso-geral", 1]]);
});

test("entrada vazia, linha final e texto fora do formato", () => {
  assert.deepEqual(analisar(""), {linhas: 0, sinalizados: 0, grupos: []});
  assert.equal(analisar("abc\n\n").linhas, 2);
  assert.equal(analisar("Alguém escreveu Invalid player data no manual.").sinalizados, 0);
});

test("trecho iniciado diretamente pela exceção Java", () => {
  const r = analisar("java.net.BindException: Address already in use\n\tat example.Server.open(Server.java:10)");
  assert.equal(r.grupos[0].id, "porta");
  assert.equal(r.sinalizados, 1);
});

test("grupos exibem no máximo três evidências sem perder a contagem", () => {
  const r = analisar(Array(10).fill("[00:00:00 WARN]: sem regra").join("\n"));
  assert.equal(r.grupos[0].ocorrencias, 10);
  assert.deepEqual(r.grupos[0].amostras.map(a => a.numero), [1, 2, 3]);
});

test("resumo exportado mantém números de linha e omite dados do log", () => {
  const r = analisar("[12:00:00 ERROR]: JogadorExemplo em 192.0.2.11: Invalid player data");
  assert.match(r.grupos[0].amostras[0].trecho, /JogadorExemplo/);
  const txt = resumir(r);
  assert.match(txt, /Linhas de exemplo: 1/);
  assert.doesNotMatch(txt, /JogadorExemplo|192\.0\.2|Invalid player data/);
});

test("resumo de um arquivo sem sinais", () => {
  assert.match(resumir(analisar("[12:00:00 INFO]: Done")), /Nenhum sinal reconhecido/);
});
