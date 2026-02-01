const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  // ============================
  // PRODUTOS
  // ============================

  listarProdutos: () => ipcRenderer.invoke("get-produtos"),

  buscarProdutoPorCodigo: (termo) =>
    ipcRenderer.invoke("get-produto-por-codigo", termo),

  cadastrarProduto: (produto) =>
    ipcRenderer.invoke("cadastrar-produto", produto),

  // ============================
  // VENDAS (PDV)
  // ============================

  finalizarVenda: (dadosVenda) =>
    ipcRenderer.invoke("finalizar-venda", dadosVenda),
});
