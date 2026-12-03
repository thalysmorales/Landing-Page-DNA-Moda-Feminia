/* sacola.js - lógica da sacola + menu hambúrguer (usado pela loja e pela página da sacola) */
const CHAVE = "dna_sacola";            // nome da "gaveta" no navegador da cliente
const NUMERO_LOJA = "5534991559855";   // 55 + DDD + número. CONFIRA com a Dayana.

// Lê a sacola. NÃO filtra por PRODUTOS: o contador roda antes dos dados chegarem.
function lerSacola() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) || []; }
  catch { return []; }
}

function salvarSacola(itens) {
  try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch {}
  atualizarContador();
}

// Junta linhas repetidas (mesma peça + mesmo tamanho) somando quantidades.
function unirDuplicados(itens) {
  const r = [];
  itens.forEach(it => {
    const ex = r.find(x => x.codigo === it.codigo && x.tamanho === it.tamanho);
    if (ex) ex.qtd += it.qtd; else r.push({ ...it });
  });
  return r;
}

function adicionarNaSacola(codigo, tamanho, qtd) {
  const itens = lerSacola();
  itens.push({ codigo, tamanho, qtd });   // guarda só código, tamanho e qtd (nunca preço)
  salvarSacola(unirDuplicados(itens));
}

// Número no ícone: soma as QUANTIDADES (2 peças iguais = 2).
function atualizarContador() {
  const el = document.getElementById("contadorSacola");
  if (!el) return;
  const total = lerSacola().reduce((soma, i) => soma + i.qtd, 0);
  el.textContent = total;
  el.hidden = total === 0;
}

function formatarPreco(valor) {
  // remove o espaço depois do R$ para ficar "R$100,00", como no design
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\s/g, "");
}

// Serve pro "Comprar agora" (1 item) e pra sacola (vários): recebe uma lista.
function abrirWhatsApp(itens) {
  let total = 0;
  const linhas = itens.map(it => {
    const p = PRODUTOS[it.codigo];
    const sub = p.preco * it.qtd;
    total += sub;
    return `${it.qtd}x ${p.nome} (cód. ${it.codigo}) - Tam ${it.tamanho} - ${formatarPreco(sub)}`;
  });
  const texto = `Olá! Quero solicitar estas peças:\n${linhas.join("\n")}\nTotal: ${formatarPreco(total)}`;
  window.open(`https://wa.me/${NUMERO_LOJA}?text=${encodeURIComponent(texto)}`, "_blank");
}

atualizarContador();

/* ========== MENU HAMBÚRGUER (celular) ==========
   Precisa de: <button id="btnMenu"> e <div class="linksNavegador" id="linksMenu">.
   Se o id="linksMenu" faltar no HTML, o menu simplesmente não funciona. */
(function () {
  const botao = document.getElementById("btnMenu");
  const menu  = document.getElementById("linksMenu");
  if (!botao || !menu) return;
  const icone = botao.querySelector("i");

  function definir(aberto) {
    menu.classList.toggle("aberto", aberto);
    botao.setAttribute("aria-expanded", aberto);
    botao.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
    icone.className = aberto ? "bi bi-x-lg" : "bi bi-list";
  }

  botao.addEventListener("click", () => definir(!menu.classList.contains("aberto")));
  menu.addEventListener("click", e => { if (e.target.closest("a")) definir(false); });
  document.addEventListener("click", e => { if (!e.target.closest(".navegador")) definir(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") definir(false); });
  matchMedia("(min-width: 769px)").addEventListener("change", e => { if (e.matches) definir(false); });
})();
