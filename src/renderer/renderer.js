// src/renderer/renderer.js

async function carregarPagina(nomeDaPagina) {
  const container = document.getElementById("conteudo-dinamico");

  // Feedback visual rápido de carregamento
  container.innerHTML = `<div style="padding:20px;">Carregando...</div>`;

  try {
    // 1. Busca o arquivo HTML da página
    const resposta = await fetch(`./pages/${nomeDaPagina}.html`);
    if (!resposta.ok)
      throw new Error(`Página [${nomeDaPagina}] não encontrada.`);

    const html = await resposta.text();

    // 2. Injeta o HTML no container principal
    container.innerHTML = html;

    // 3. Gerenciamento de Scripts (Limpeza e Injeção)
    const scriptExistente = document.getElementById("script-dinamico");
    if (scriptExistente) scriptExistente.remove();

    const novoScript = document.createElement("script");
    // O timestamp (?t=...) evita que o sistema carregue uma versão antiga (cache) do seu JS
    novoScript.src = `./pages/${nomeDaPagina}.js?t=${new Date().getTime()}`;
    novoScript.id = "script-dinamico";
    novoScript.type = "text/javascript";

    // 4. Anexa o script ao corpo do documento para execução
    document.body.appendChild(novoScript);

    console.log(`ERP Log: Navegou para [${nomeDaPagina}]`);
  } catch (error) {
    console.error("Erro de navegação:", error);
    container.innerHTML = `
          <div style="color:red; padding:20px; border: 2px solid red; background: #fff;">
              <h3>⚠️ Erro ao carregar módulo</h3>
              <p>${error.message}</p>
          </div>`;
  }
}

// Inicialização automática: carrega a tela de venda assim que o Electron abrir
window.addEventListener("DOMContentLoaded", () => {
  carregarPagina("venda");
});
