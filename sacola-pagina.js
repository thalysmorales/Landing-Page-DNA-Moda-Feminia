/* sacola-pagina.js - desenha a sacola (vazia ou cheia) a partir do localStorage */
const lista = document.getElementById("sacolaLista");

function desenhar() {
  const itens = lerSacola();
  const vazia = itens.length === 0;
  document.getElementById("sacolaVazia").hidden = !vazia;
  document.getElementById("sacolaCheia").hidden = vazia;
  if (vazia) return;

  // Uma linha por item: funciona com 1 ou 50 produtos
  lista.innerHTML = itens.map((it, i) => {
    const p = PRODUTOS[it.codigo];
    const tams = [...new Set([...p.tamanhos, it.tamanho])];   // mantém o tamanho atual na lista
    const opcoes = tams.map(t => `<option ${t === it.tamanho ? "selected" : ""}>${t}</option>`).join("");
    return `
      <div class="sacolaLinha" data-i="${i}">
        <div class="colProduto">
          <img src="${p.img}" alt="${p.nome}">
          <div><strong>${p.nome}</strong><p>Código do Produto: ${it.codigo}</p></div>
        </div>
        <div><select data-acao="tamanho" aria-label="Tamanho">${opcoes}</select></div>
        <div>
          <div class="stepper">
            <button data-acao="menos" aria-label="Diminuir">−</button>
            <span>${it.qtd}</span>
            <button data-acao="mais" aria-label="Aumentar">+</button>
          </div>
        </div>
        <div class="colPreco">${formatarPreco(p.preco)}</div>
        <div class="colSub"><strong>${formatarPreco(p.preco * it.qtd)}</strong></div>
        <button class="lixeira" data-acao="remover" aria-label="Remover"><i class="bi bi-trash3-fill"></i></button>
      </div>`;
  }).join("");

  const total = itens.reduce((s, it) => s + PRODUTOS[it.codigo].preco * it.qtd, 0);
  document.getElementById("sacolaTotal").textContent = formatarPreco(total);
}

// UM ouvinte na lista toda (delegação)
lista.addEventListener("click", e => {
  const botao = e.target.closest("[data-acao]");
  if (!botao) return;
  const acao = botao.dataset.acao;
  if (!["mais", "menos", "remover"].includes(acao)) return;
  const i = Number(botao.closest(".sacolaLinha").dataset.i);
  const itens = lerSacola();
  const max = PRODUTOS[itens[i].codigo].estoque[itens[i].tamanho] || 1;
  if (acao === "mais") itens[i].qtd = Math.min(max, itens[i].qtd + 1);
  if (acao === "menos") itens[i].qtd = Math.max(1, itens[i].qtd - 1);
  if (acao === "remover") itens.splice(i, 1);
  salvarSacola(itens);
  desenhar();
});

// Trocou o tamanho: se já existir a mesma peça nesse tamanho, junta as linhas
lista.addEventListener("change", e => {
  if (e.target.dataset.acao !== "tamanho") return;
  const i = Number(e.target.closest(".sacolaLinha").dataset.i);
  const itens = lerSacola();
  itens[i].tamanho = e.target.value;
  salvarSacola(unirDuplicados(itens));
  desenhar();
});

document.getElementById("finalizar").addEventListener("click", () => {
  abrirWhatsApp(lerSacola());
  salvarSacola([]);
  desenhar();
});

(async function iniciar() {
  await carregarProdutos();
  // Remove da sacola peças que saíram do catálogo (senão a linha quebraria)
  salvarSacola(lerSacola().filter(i => PRODUTOS[i.codigo]));
  desenhar();
})();
