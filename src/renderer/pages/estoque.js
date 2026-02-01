// src/renderer/pages/estoque.js

window.salvarNovoProduto = async function () {
  console.log("Iniciando cadastro de produto no ERP...");

  // Captura dos novos campos do banco
  const nome = document.getElementById("cad-nome").value;
  const precoCusto = document.getElementById("cad-preco-custo").value; // Novo campo sugerido no HTML
  const precoVenda = document.getElementById("cad-preco").value; // Era cad-preco
  const estoqueInicial = document.getElementById("cad-estoque").value;
  const codigo = document.getElementById("cad-codigo").value;

  // Validação básica
  if (!nome || !precoVenda || !codigo) {
    alert("Atenção: Nome, Preço de Venda e Código são obrigatórios!");
    return;
  }

  // Montagem do objeto conforme a nova estrutura da tabela 'produtos'
  const produto = {
    nome: nome,
    preco_custo: parseFloat(precoCusto) || 0,
    preco_venda: parseFloat(precoVenda),
    estoque: parseFloat(estoqueInicial) || 0, // Será usado para a movimentação inicial no main.js
    codigo_barras: codigo,
    categoria_id: 1, // Categoria 'Geral' criada no seu seed inicial
  };

  try {
    // Envia para o IPC Main que já ajustamos para lidar com o ERP
    const res = await window.api.cadastrarProduto(produto);

    if (res.sucesso) {
      alert(`✅ ${nome} cadastrado com sucesso!`);

      // Limpeza de campos inteligente
      limparFormularioEstoque();

      // Foco volta para o nome para agilizar o próximo cadastro
      document.getElementById("cad-nome").focus();
    } else {
      alert("❌ Erro ao gravar: " + res.erro);
    }
  } catch (err) {
    console.error("Erro na comunicação API:", err);
    alert("Erro crítico de comunicação com o banco de dados.");
  }
};

function limparFormularioEstoque() {
  const campos = [
    "cad-nome",
    "cad-preco-custo",
    "cad-preco",
    "cad-estoque",
    "cad-codigo",
  ];
  campos.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}
