(() => {
  "use strict";

  const porId = id => document.getElementById(id);
  const estado = porId("estado");
  const resultado = porId("resultado");
  const numeros = new Intl.NumberFormat("pt-BR");
  let ultimo = null;
  let leitura = 0;

  function iniciar() {
    ultimo = null;
    resultado.hidden = true;
    porId("grupos").replaceChildren();
    estado.textContent = "";
    return ++leitura;
  }

  function mostrar(texto, origem) {
    if (!texto.trim()) {
      estado.textContent = "O log está vazio. Escolha um arquivo ou cole um trecho com conteúdo.";
      return;
    }
    ultimo = TrilhaLog.analisar(texto);
    porId("origem").textContent = origem;
    porId("linhas").textContent = numeros.format(ultimo.linhas);
    porId("registros").textContent = numeros.format(ultimo.sinalizados);
    porId("categorias").textContent = numeros.format(ultimo.grupos.length);
    const grupos = porId("grupos");
    for (const grupo of ultimo.grupos) {
      const artigo = porId("grupo").content.firstElementChild.cloneNode(true);
      artigo.classList.add(grupo.tipo);
      artigo.querySelector(".nivel").textContent = grupo.tipo === "erro" ? "Erro" : "Aviso";
      artigo.querySelector(".contagem").textContent = grupo.ocorrencias + (grupo.ocorrencias === 1 ? " registro" : " registros");
      artigo.querySelector("h3").textContent = grupo.titulo;
      artigo.querySelector(".passo").textContent = grupo.passo;
      for (const amostra of grupo.amostras) {
        const item = document.createElement("li");
        const numero = document.createElement("span");
        numero.textContent = "Linha " + numeros.format(amostra.numero);
        const codigo = document.createElement("code");
        codigo.textContent = amostra.trecho;
        item.append(numero, codigo);
        artigo.querySelector("ul").append(item);
      }
      grupos.append(artigo);
    }
    if (!ultimo.grupos.length) {
      const aviso = document.createElement("p");
      aviso.className = "vazio";
      aviso.textContent = "Nenhum sinal reconhecido neste trecho. Se houve uma falha, inclua as linhas próximas ao horário do problema.";
      grupos.append(aviso);
    }
    estado.textContent = "";
    resultado.hidden = false;
    porId("relatorio-titulo").focus();
  }

  porId("arquivo").addEventListener("change", async evento => {
    const arquivo = evento.target.files[0];
    if (!arquivo) return;
    evento.target.value = "";
    const id = iniciar();
    if (arquivo.size > TrilhaLog.limite) {
      estado.textContent = "O arquivo ultrapassa 8 MiB. Cole apenas o trecho próximo à falha.";
      return;
    }
    if (!/\.(txt|log)$/i.test(arquivo.name)) {
      estado.textContent = "Escolha um arquivo .log ou .txt. Para um .gz, descompacte primeiro.";
      return;
    }
    estado.textContent = "Lendo o arquivo…";
    try {
      const texto = await arquivo.text();
      if (id === leitura) mostrar(texto, arquivo.name);
    } catch {
      if (id === leitura) estado.textContent = "O navegador não conseguiu ler o arquivo. Tente colar um trecho.";
    }
  });

  porId("demo").addEventListener("click", () => {
    iniciar();
    mostrar(TrilhaLog.exemplo, "Exemplo fictício · servidor com mods");
  });

  porId("analisar").addEventListener("click", () => {
    iniciar();
    const texto = porId("texto").value;
    if (new Blob([texto]).size > TrilhaLog.limite) {
      estado.textContent = "O trecho ultrapassa 8 MiB. Selecione menos linhas e tente novamente.";
      return;
    }
    mostrar(texto, "Trecho colado");
  });

  porId("exportar").addEventListener("click", () => {
    if (!ultimo) return;
    const url = URL.createObjectURL(new Blob([TrilhaLog.resumir(ultimo)], {type: "text/plain;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "trilhalog-resumo.txt";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
})();
