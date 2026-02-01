// Estado local da venda
if (typeof carrinho === "undefined") {
  var carrinho = [];
} else {
  carrinho = [];
}

const inputCodigo = document.getElementById("barcode-input");
const inputQtd = document.getElementById("qty-input");
const tabelaItens = document.getElementById("cart-table-body");
const displayTotal = document.getElementById("subtotal");
const inputDesconto = document.getElementById("venda-desconto");
const previewPreco = document.getElementById("unit-price-preview");
const sugestoesBox = document.getElementById("autocomplete-suggestions");

// Foco inicial
setTimeout(() => inputCodigo?.focus(), 200);

// --- 1. LÓGICA DE AUTO-COMPLETE ---

inputCodigo?.addEventListener("input", async (e) => {
  const termo = e.target.value.trim();

  if (termo.length < 2) {
    fecharSugestoes();
    return;
  }

  // O handler 'get-produtos' no main.js já retorna preco_venda como preco
  const produtos = await window.api.listarProdutos();
  const filtrados = produtos
    .filter(
      (p) =>
        p.nome.toLowerCase().includes(termo.toLowerCase()) ||
        p.codigo_barras.includes(termo)
    )
    .slice(0, 8);

  if (filtrados.length > 0) {
    exibirSugestoes(filtrados);
  } else {
    fecharSugestoes();
  }
});

function exibirSugestoes(lista) {
  if (!sugestoesBox) return;
  sugestoesBox.innerHTML = "";
  sugestoesBox.style.display = "block";

  lista.forEach((p) => {
    const item = document.createElement("div");
    item.className = "suggestion-item";
    // Ajustado para usar preco_venda
    item.innerHTML = `
          <span>${p.nome}</span>
          <span style="font-weight: bold; color: #2e7d32;">R$ ${p.preco_venda.toFixed(
            2
          )}</span>
      `;
    item.onclick = () => selecionarProduto(p);
    sugestoesBox.appendChild(item);
  });
}

function selecionarProduto(p) {
  inputCodigo.value = p.codigo_barras;
  // Ajustado para usar preco_venda
  if (previewPreco) previewPreco.value = `R$ ${p.preco_venda.toFixed(2)}`;
  fecharSugestoes();
  inputCodigo.focus();
}

function fecharSugestoes() {
  if (sugestoesBox) {
    sugestoesBox.innerHTML = "";
    sugestoesBox.style.display = "none";
  }
}

document.addEventListener("click", (e) => {
  if (e.target !== inputCodigo) fecharSugestoes();
});

// --- 2. ATALHOS E EVENTOS ---

function gerenciarAtalhosVenda(e) {
  if (e.key === "F2") {
    e.preventDefault();
    finalizarVenda();
  }
  if (e.key === "Escape") {
    if (sugestoesBox && sugestoesBox.style.display === "block") {
      fecharSugestoes();
    } else {
      cancelarVenda();
    }
  }
}

window.removeEventListener("keydown", gerenciarAtalhosVenda);
window.addEventListener("keydown", gerenciarAtalhosVenda);
inputDesconto?.addEventListener("input", renderizarTabela);

// --- 3. LÓGICA DE BUSCA E ADIÇÃO ---

async function processarEntrada(e) {
  if (e.key === "Enter") {
    const termo = inputCodigo.value.trim();
    const qtd = parseFloat(inputQtd.value) || 1;

    if (!termo) return;

    // O main.js agora retorna o objeto do banco ERP
    const produto = await window.api.buscarProdutoPorCodigo(termo);

    if (produto) {
      // Nota: o estoque agora vem da soma de movimentações no futuro,
      // por enquanto validamos se existe preco_venda
      adicionarAoCarrinho(produto, qtd);
    } else {
      alert("Produto não encontrado!");
    }

    inputCodigo.value = "";
    inputQtd.value = "1";
    if (previewPreco) previewPreco.value = "";
    fecharSugestoes();
    inputCodigo.focus();
  }
}
inputCodigo.addEventListener("keypress", processarEntrada);

// --- 4. MANIPULAÇÃO DO CARRINHO ---

window.alterarQuantidade = function (index, delta) {
  const item = carrinho[index];
  const novaQtd = item.qtd + delta;

  if (novaQtd <= 0) {
    window.removerItem(index);
  } else {
    item.qtd = novaQtd;
    renderizarTabela();
  }
};

window.removerItem = function (index) {
  if (confirm(`Remover "${carrinho[index].nome}"?`)) {
    carrinho.splice(index, 1);
    renderizarTabela();
  }
};

function adicionarAoCarrinho(produto, qtd) {
  const itemExistente = carrinho.find((item) => item.id === produto.id);
  if (itemExistente) {
    itemExistente.qtd += qtd;
  } else {
    carrinho.push({ ...produto, qtd });
  }
  renderizarTabela();
}

// --- 5. RENDERIZAÇÃO ---

function renderizarTabela() {
  if (!tabelaItens) return;

  tabelaItens.innerHTML = "";
  let somaSubtotal = 0;
  let totalVolumes = 0;

  carrinho.forEach((item, index) => {
    // Usando preco_venda do banco ERP
    const totalItem = item.preco_venda * item.qtd;
    somaSubtotal += totalItem;
    totalVolumes += item.qtd;

    const row = document.createElement("tr");
    row.innerHTML = `
          <td>${index + 1}</td>
          <td>${item.codigo_barras}</td>
          <td>${item.nome}</td>
          <td style="text-align: center;">${item.unidade || "UN"}</td>
          <td style="text-align: center; white-space: nowrap;">
              <button class="btn-grid" onclick="alterarQuantidade(${index}, -1)">-</button>
              <span style="display: inline-block; min-width: 30px; font-weight: bold;">${
                item.qtd
              }</span>
              <button class="btn-grid" onclick="alterarQuantidade(${index}, 1)">+</button>
          </td>
          <td>R$ ${item.preco_venda.toFixed(2)}</td>
          <td><strong>R$ ${totalItem.toFixed(2)}</strong></td>
          <td style="text-align: center;">
              <button onclick="removerItem(${index})" style="color: red; border: none; background: none; cursor: pointer; font-weight: bold;">X</button>
          </td>
      `;
    tabelaItens.appendChild(row);
  });

  const desconto = parseFloat(inputDesconto.value) || 0;
  const valorLiquido = somaSubtotal - desconto;

  document.getElementById("total-itens").innerText = totalVolumes;
  displayTotal.innerText = somaSubtotal.toFixed(2);
  document.getElementById(
    "valor-liquido"
  ).innerText = `R$ ${valorLiquido.toFixed(2)}`;
}

// --- 6. FINALIZAÇÃO ---

async function finalizarVenda() {
  if (carrinho.length === 0) return alert("Carrinho vazio!");

  const subtotal = carrinho.reduce(
    (acc, item) => acc + item.preco_venda * item.qtd,
    0
  );
  const desconto = parseFloat(inputDesconto.value) || 0;

  const dadosVenda = {
    total: subtotal - desconto,
    desconto: desconto,
    itens: carrinho,
    cliente_id: null, // Pode ser expandido futuramente
  };

  const resultado = await window.api.finalizarVenda(dadosVenda);

  if (resultado.sucesso) {
    alert("💰 VENDA FINALIZADA COM SUCESSO!");
    carrinho = [];
    inputDesconto.value = "0.00";
    renderizarTabela();
    inputCodigo.focus();
  } else {
    alert("Erro ao finalizar: " + resultado.erro);
  }
}

function cancelarVenda() {
  if (carrinho.length > 0 && confirm("Cancelar venda atual?")) {
    carrinho = [];
    inputDesconto.value = "0.00";
    renderizarTabela();
    inputCodigo.focus();
  }
}

document.getElementById("btn-finalizar").onclick = finalizarVenda;
document.getElementById("btn-cancelar").onclick = cancelarVenda;
