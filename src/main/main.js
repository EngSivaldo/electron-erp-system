const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const db = require("../../database/db");

let mainWindow;

// Constantes de contexto (Em um sistema real, viriam do Login)
const EMPRESA_PADRAO = 1;
const USUARIO_PADRAO = 1;
const ESTOQUE_PADRAO = 1;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: "Sistema Integrado - PDV Profissional ERP",
    webPreferences: {
      preload: path.join(__dirname, "../preload/preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// ==========================================
// CANAIS DE COMUNICAÇÃO (IPC) - NOVO MODELO ERP
// ==========================================

// 1. Listar todos os produtos (Ajustado para preco_venda)
ipcMain.handle("get-produtos", async () => {
  try {
    return db
      .prepare(
        `
      SELECT *, preco_venda as preco 
      FROM produtos 
      WHERE empresa_id = ? AND ativo = 1 
      ORDER BY nome ASC
    `
      )
      .all(EMPRESA_PADRAO);
  } catch (error) {
    console.error("Erro ao listar produtos:", error);
    return [];
  }
});

// 2. Busca Híbrida (Ajustado para nova estrutura)
ipcMain.handle("get-produto-por-codigo", (event, termo) => {
  try {
    // Busca por código de barras
    let produto = db
      .prepare(
        `
      SELECT *, preco_venda as preco 
      FROM produtos 
      WHERE codigo_barras = ? AND empresa_id = ?
    `
      )
      .get(termo, EMPRESA_PADRAO);

    // Se não achar, busca por nome
    if (!produto) {
      produto = db
        .prepare(
          `
        SELECT *, preco_venda as preco 
        FROM produtos 
        WHERE nome LIKE ? AND empresa_id = ?
      `
        )
        .get(`%${termo}%`, EMPRESA_PADRAO);
    }
    return produto;
  } catch (error) {
    console.error("Erro na busca avançada:", error);
    return null;
  }
});

// 3. Finalizar Venda com Transação (ERP Completo)
ipcMain.handle("finalizar-venda", (event, dados) => {
  const transacao = db.transaction((venda) => {
    // A. Criar o Registro da Venda
    const stmtVenda = db.prepare(`
      INSERT INTO vendas (empresa_id, cliente_id, usuario_id, status, total) 
      VALUES (?, ?, ?, 'finalizada', ?)
    `);
    const info = stmtVenda.run(
      EMPRESA_PADRAO,
      venda.cliente_id || null,
      USUARIO_PADRAO,
      venda.total
    );
    const vendaId = info.lastInsertRowid;

    // B. Preparar statements para os itens e estoque
    const stmtItem = db.prepare(`
      INSERT INTO venda_itens (venda_id, produto_id, quantidade, preco_unitario, subtotal) 
      VALUES (?, ?, ?, ?, ?)
    `);

    const stmtMovEstoque = db.prepare(`
      INSERT INTO estoque_movimentacoes (empresa_id, produto_id, estoque_id, tipo, quantidade, origem, origem_id)
      VALUES (?, ?, ?, 'saida', ?, 'venda', ?)
    `);

    // C. Processar cada item do carrinho
    for (const item of venda.itens) {
      const subtotalItem = item.qtd * item.preco_venda;

      // Grava o item da venda
      stmtItem.run(vendaId, item.id, item.qtd, item.preco_venda, subtotalItem);

      // Gera a movimentação de saída de estoque
      stmtMovEstoque.run(
        EMPRESA_PADRAO,
        item.id,
        ESTOQUE_PADRAO,
        item.qtd,
        vendaId
      );
    }

    // D. Gerar o Contas a Receber (Financeiro)
    db.prepare(
      `
      INSERT INTO contas_receber (empresa_id, venda_id, valor, data_vencimento, status)
      VALUES (?, ?, ?, date('now'), 'pendente')
    `
    ).run(EMPRESA_PADRAO, vendaId, venda.total);

    return { sucesso: true, vendaId };
  });

  try {
    return transacao(dados);
  } catch (error) {
    console.error("Falha na transação de venda ERP:", error);
    return { sucesso: false, erro: error.message };
  }
});

// 4. Gravar Novo Produto (Ajustado para o novo Cadastro)
ipcMain.handle("cadastrar-produto", async (event, produto) => {
  try {
    const stmt = db.prepare(`
      INSERT INTO produtos (empresa_id, categoria_id, nome, preco_custo, preco_venda, codigo_barras, ativo) 
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);

    const info = stmt.run(
      EMPRESA_PADRAO,
      produto.categoria_id || 1, // Geral
      produto.nome,
      produto.preco_custo || 0,
      produto.preco_venda,
      produto.codigo_barras
    );

    // Se houver estoque inicial, gera uma movimentação de entrada
    if (produto.estoque > 0) {
      db.prepare(
        `
            INSERT INTO estoque_movimentacoes (empresa_id, produto_id, estoque_id, tipo, quantidade, origem)
            VALUES (?, ?, ?, 'entrada', ?, 'cadastro_inicial')
        `
      ).run(
        EMPRESA_PADRAO,
        info.lastInsertRowid,
        ESTOQUE_PADRAO,
        produto.estoque
      );
    }

    return { sucesso: true, id: info.lastInsertRowid };
  } catch (error) {
    console.error("Erro ao cadastrar no SQLite:", error);
    return { sucesso: false, erro: error.message };
  }
});
