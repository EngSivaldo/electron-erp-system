const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "erp.db");
const db = new Database(dbPath, { verbose: console.log });

// Ativar FKs no SQLite
db.pragma("foreign_keys = ON");

const initDb = () => {
  const queries = [

/* ================= EMPRESAS ================= */

`CREATE TABLE IF NOT EXISTS empresas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    razao_social TEXT NOT NULL,
    nome_fantasia TEXT,
    cnpj TEXT UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`,

/* ================= USUÁRIOS ================= */

`CREATE TABLE IF NOT EXISTS perfis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL
)`,

`CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    perfil_id INTEGER,
    nome TEXT,
    email TEXT UNIQUE,
    senha_hash TEXT,
    ativo INTEGER DEFAULT 1,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id),
    FOREIGN KEY (perfil_id) REFERENCES perfis(id)
)`,

/* ================= CLIENTES ================= */

`CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    nome TEXT NOT NULL,
    documento TEXT,
    telefone TEXT,
    email TEXT,
    ativo INTEGER DEFAULT 1,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id)
)`,

/* ================= FORNECEDORES ================= */

`CREATE TABLE IF NOT EXISTS fornecedores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    razao_social TEXT,
    cnpj TEXT,
    telefone TEXT,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id)
)`,

/* ================= CATEGORIAS ================= */

`CREATE TABLE IF NOT EXISTS categorias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    nome TEXT,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id)
)`,

/* ================= PRODUTOS ================= */

`CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    categoria_id INTEGER,
    nome TEXT NOT NULL,
    sku TEXT,
    codigo_barras TEXT UNIQUE,
    preco_custo REAL,
    preco_venda REAL,
    estoque_minimo REAL DEFAULT 0,
    ativo INTEGER DEFAULT 1,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id),
    FOREIGN KEY (categoria_id) REFERENCES categorias(id)
)`,

/* ================= ESTOQUES ================= */

`CREATE TABLE IF NOT EXISTS estoques (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    nome TEXT,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id)
)`,

`CREATE TABLE IF NOT EXISTS estoque_movimentacoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    produto_id INTEGER,
    estoque_id INTEGER,
    tipo TEXT, -- entrada/saida/ajuste
    origem TEXT,
    origem_id INTEGER,
    quantidade REAL,
    data_movimentacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id),
    FOREIGN KEY (produto_id) REFERENCES produtos(id),
    FOREIGN KEY (estoque_id) REFERENCES estoques(id)
)`,

/* ================= VENDAS ================= */

`CREATE TABLE IF NOT EXISTS vendas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    cliente_id INTEGER,
    usuario_id INTEGER,
    data_venda DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT,
    total REAL,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id),
    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
)`,

`CREATE TABLE IF NOT EXISTS venda_itens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venda_id INTEGER,
    produto_id INTEGER,
    quantidade REAL,
    preco_unitario REAL,
    subtotal REAL,
    FOREIGN KEY (venda_id) REFERENCES vendas(id),
    FOREIGN KEY (produto_id) REFERENCES produtos(id)
)`,

/* ================= COMPRAS ================= */

`CREATE TABLE IF NOT EXISTS compras (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    fornecedor_id INTEGER,
    usuario_id INTEGER,
    data_compra DATETIME DEFAULT CURRENT_TIMESTAMP,
    total REAL,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id),
    FOREIGN KEY (fornecedor_id) REFERENCES fornecedores(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
)`,

`CREATE TABLE IF NOT EXISTS compra_itens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    compra_id INTEGER,
    produto_id INTEGER,
    quantidade REAL,
    preco_custo REAL,
    FOREIGN KEY (compra_id) REFERENCES compras(id),
    FOREIGN KEY (produto_id) REFERENCES produtos(id)
)`,

/* ================= FINANCEIRO ================= */

`CREATE TABLE IF NOT EXISTS contas_receber (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    cliente_id INTEGER,
    venda_id INTEGER,
    valor REAL,
    data_vencimento DATE,
    data_pagamento DATE,
    status TEXT,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id),
    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (venda_id) REFERENCES vendas(id)
)`,

`CREATE TABLE IF NOT EXISTS contas_pagar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id INTEGER,
    fornecedor_id INTEGER,
    compra_id INTEGER,
    valor REAL,
    data_vencimento DATE,
    status TEXT,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id),
    FOREIGN KEY (fornecedor_id) REFERENCES fornecedores(id),
    FOREIGN KEY (compra_id) REFERENCES compras(id)
)`,

/* ================= ÍNDICES ================= */

`CREATE INDEX IF NOT EXISTS idx_produto_nome ON produtos(nome)`,
`CREATE INDEX IF NOT EXISTS idx_cliente_nome ON clientes(nome)`,
`CREATE INDEX IF NOT EXISTS idx_venda_data ON vendas(data_venda)`

  ];

  queries.forEach(q => db.prepare(q).run());

  /* ================= SEED INICIAL ================= */

  const empresa = db.prepare("SELECT COUNT(*) as c FROM empresas").get();

  if (empresa.c === 0) {

    const empId = db.prepare(
      `INSERT INTO empresas (razao_social, nome_fantasia)
       VALUES ('Empresa Demo LTDA','Empresa Demo')`
    ).run().lastInsertRowid;

    db.prepare("INSERT INTO perfis (nome) VALUES ('Admin')").run();

    db.prepare(`
      INSERT INTO usuarios (empresa_id, perfil_id, nome, email, senha_hash)
      VALUES (?,?, 'Administrador','admin@admin.com','123')
    `).run(empId, 1);

    db.prepare(`
      INSERT INTO categorias (empresa_id,nome)
      VALUES (?, 'Geral')
    `).run(empId);

    db.prepare(`
      INSERT INTO produtos
      (empresa_id,categoria_id,nome,preco_venda,codigo_barras)
      VALUES (?,?,?,?,?)
    `).run(empId,1,"Produto Teste",10.0,"0001");

    db.prepare(`
      INSERT INTO estoques (empresa_id,nome)
      VALUES (?, 'Principal')
    `).run(empId);

    console.log("✅ ERP inicializado com sucesso!");
  }
};

initDb();

module.exports = db;
