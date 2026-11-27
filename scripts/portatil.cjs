// Gera a edição de arquivo único a partir dos mesmos fontes usados no GitHub Pages.
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const ler = arquivo => fs.readFileSync(path.join(raiz, arquivo), "utf8");
const html = ler("index.html")
  .replace('<link rel="stylesheet" href="src/estilo.css">', () => "<style>\n" + ler("src/estilo.css") + "\n</style>")
  .replace(/<script src="(src\/[a-z]+\.js)"><\/script>/g, (_, arquivo) =>
    "<script>\n" + ler(arquivo).replace(/<\/script/gi, "<\\/script") + "\n</script>");
fs.writeFileSync(process.argv[2] || "TrilhaLog.html", html, "utf8");
