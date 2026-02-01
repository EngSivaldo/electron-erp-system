// pages/financeiro.js

async function carregarFinanceiro() {
  const tbody = document.getElementById("finance-table-body");
  // Aqui usaremos uma função que buscaremos no main.js
  const registros = await window.api.listarContasReceber();

  tbody.innerHTML = "";

  registros.forEach((conta) => {
    const row = document.createElement("tr");
    const statusClasse =
      conta.status === "pendente" ? "status-pendente" : "status-pago";

    row.innerHTML = `
          <td>#${conta.venda_id}</td>
          <td>${new Date(conta.data_vencimento).toLocaleDateString(
            "pt-BR"
          )}</td>
          <td>${conta.cliente_nome || "Consumidor Final"}</td>
          <td>R$ ${conta.valor.toFixed(2)}</td>
          <td class="${statusClasse}">${conta.status.toUpperCase()}</td>
          <td>
              ${
                conta.status === "pendente"
                  ? `<button onclick="baixarConta(${conta.id})" class="btn-grid" style="color: green;">Confirmar Recebimento</button>`
                  : "✅"
              }
          </td>
      `;
    tbody.appendChild(row);
  });
}

async function baixarConta(id) {
  if (confirm("Confirmar que este valor foi recebido?")) {
    const res = await window.api.baixarContaReceber(id);
    if (res.sucesso) carregarFinanceiro();
  }
}

// Inicia ao carregar a página
carregarFinanceiro();
