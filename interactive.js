/* script.js - GSAP (rolagem suave + traço do menu), catálogo e modal */
gsap.registerPlugin(ScrollToPlugin);
const $ = id => document.getElementById(id);

/* ========== NAVEGAÇÃO SUAVE + TRAÇO ========== */
const links = document.querySelectorAll(".linksNavegador a");
const traco = document.querySelector(".tracoNav");
const navegador = document.querySelector(".navegador");
let linkAtivo = null;   // link que está com o traço embaixo agora
let rolando = false;    // true enquanto a rolagem suave de um clique está rodando

// Mede posição e largura do link e desliza o traço até lá.
// O "if" no começo evita o erro "GSAP target null not found" caso o
// <span class="tracoNav"> esteja faltando no HTML.
function moverTraco(link, animar = true) {
  if (!traco || !link) return;
  linkAtivo = link;
  const l = link.getBoundingClientRect();
  const pai = link.parentElement.getBoundingClientRect();
  gsap.to(traco, {
    x: l.left - pai.left, width: l.width, opacity: 1,
    duration: animar ? 0.4 : 0, ease: "power2.out", overwrite: true
  });
}

links.forEach(link => {
  link.addEventListener("click", e => {
    e.preventDefault();                                   // cancela o pulo seco
    const alvo = document.querySelector(link.getAttribute("href"));
    rolando = true;                                       // avisa o "espião" pra não mexer no traço
    moverTraco(link);
    gsap.to(window, {
      duration: 1, ease: "power2.inOut",
      // Usa a altura de .navegador (e não do <nav>): como o <nav> tem
      // display:contents no CSS, ele não tem caixa e a altura dele é sempre 0.
      scrollTo: { y: alvo, offsetY: navegador.offsetHeight },
      onComplete: () => { rolando = false; },
      onInterrupt: () => { rolando = false; }             // se a pessoa rolar com o dedo/mouse no meio
    });
  });
});

// "Espião de rolagem": quando uma seção passa pela faixa do meio da tela,
// o traço vai pro link dela. É isso que coloca o traço embaixo de "Início"
// quando a página abre, e acompanha a rolagem depois.
const secoes = ["inicio", "categorias", "pecas"].map(id => document.getElementById(id)).filter(Boolean);
const espiao = new IntersectionObserver(entradas => {
  if (rolando) return;                                    // durante o clique, o traço já foi pro destino
  entradas.forEach(en => {
    if (en.isIntersecting) moverTraco(document.querySelector(`.linksNavegador a[href="#${en.target.id}"]`));
  });
}, { rootMargin: "-40% 0px -55% 0px" });                  // faixa fina no meio da tela
secoes.forEach(s => espiao.observe(s));

moverTraco(links[0], false);                              // posição inicial: embaixo de "Início"
// Fontes e imagens mudam a largura dos links depois de carregar: reposiciona
window.addEventListener("load", () => moverTraco(linkAtivo, false));
window.addEventListener("resize", () => moverTraco(linkAtivo, false));

/* ========== MODAL ========== */
let codigoAtual, tamanhoAtual, qtdAtual, modoAtual;

// Máximo = estoque do tamanho escolhido (ninguém pede mais do que existe)
const maxAtual = () => PRODUTOS[codigoAtual].estoque[tamanhoAtual] || 1;

function abrirModal(codigo, modo) {
  const p = PRODUTOS[codigo];
  codigoAtual = codigo; modoAtual = modo;
  tamanhoAtual = p.tamanhos[0];
  qtdAtual = 1;

  $("modalImg").src = p.img;
  $("modalImg").alt = p.nome;
  $("modalTitulo").textContent = p.nome;
  $("modalCodigo").textContent = "Código do Produto: " + codigo;
  $("modalTamanhos").innerHTML = p.tamanhos
    .map(t => `<button class="pilula" data-t="${t}">${t}</button>`).join("");

  // Mesmo modal, textos diferentes conforme o botão clicado
  if (modo === "comprar") {
    $("modalAcao").innerHTML = '<i class="bi bi-whatsapp"></i> Finalizar Solicitação de compra';
    $("modalAviso").textContent = "Você será direcionado para o WhatsApp";
  } else {
    $("modalAcao").innerHTML = '<i class="bi bi-bag-plus-fill"></i> Adicionar à sacola';
    $("modalAviso").textContent = "Você poderá revisar tudo antes de finalizar";
  }

  $("modalConteudo").hidden = false;
  $("modalConfirma").hidden = true;
  atualizarModal();

  $("modalFundo").hidden = false;
  document.body.style.overflow = "hidden";   // trava a rolagem atrás
  gsap.fromTo($("modalFundo"), { opacity: 0 }, { opacity: 1, duration: 0.25 });
  gsap.fromTo(".modal", { y: 40, scale: 0.95, opacity: 0 },
    { y: 0, scale: 1, opacity: 1, duration: 0.35, ease: "power3.out" });
}

// Redesenha só o que muda: pílula marcada, quantidade e preço total
function atualizarModal() {
  document.querySelectorAll("#modalTamanhos .pilula")
    .forEach(b => b.classList.toggle("ativa", b.dataset.t === tamanhoAtual));
  $("modalQtd").textContent = qtdAtual;
  $("modalPreco").textContent = formatarPreco(PRODUTOS[codigoAtual].preco * qtdAtual);
}

function fecharModal() {
  gsap.to($("modalFundo"), {
    opacity: 0, duration: 0.2, onComplete: () => {
      $("modalFundo").hidden = true;
      document.body.style.overflow = "";
    }
  });
}

function animarContador() {
  gsap.fromTo($("contadorSacola"), { scale: 1.8 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
}
/* ========== FILTRO DE CATEGORIAS ========== */
let filtroAtual = "todos";
function atualizarEstadoCatalogo(filtro, quantidadeEncontrada) {
  const estado = document.querySelector("#estadoCatalogo");

  if (filtro === "todos") {
    estado.hidden = true;
    estado.innerHTML = "";
    return;
  }

  estado.hidden = false;

  estado.innerHTML = `
        ${quantidadeEncontrada === 0
      ? '<p class="mensagemCatalogoVazio">Modelo não disponível no momento.</p>'
      : ""
    }

        <button type="button" data-ver-todos>
            Ver todos os modelos
        </button>
    `;
}

function filtrarProdutos(filtro, rolar = true) {
  filtroAtual = filtro;

  const cards = document.querySelectorAll(".cardIndividual");
  let quantidadeEncontrada = 0;

  cards.forEach(card => {
    const corresponde =
      filtro === "todos" ||
      card.dataset.categoria === filtro;

    card.style.display = corresponde ? "" : "none";

    if (corresponde) {
      quantidadeEncontrada++;
    }
  });

  atualizarEstadoCatalogo(filtro, quantidadeEncontrada);

  if (rolar) {
    gsap.to(window, {
      duration: 1,
      scrollTo: {
        y: "#pecas",
        offsetY: navegador.offsetHeight
      },
      ease: "power2.inOut"
    });
  }
}

document.querySelectorAll("[data-filtro]").forEach(botao => {
  botao.addEventListener("click", () => {
    filtrarProdutos(botao.dataset.filtro);
  });
});

document.querySelector("#estadoCatalogo").addEventListener("click", evento => {
  if (evento.target.closest("[data-ver-todos]")) {
    filtrarProdutos("todos");
  }
});

document.querySelector('.linksNavegador a[href="#pecas"]')
  .addEventListener("click", () => {
    filtrarProdutos("todos", false);
  });

// Cliques nas setas das categorias
document.querySelectorAll("[data-filtro]").forEach(botao => {
  botao.addEventListener("click", () => {
    filtrarProdutos(botao.dataset.filtro);
  });
});

// Link "Peças" mostra todas novamente
document.querySelector('.linksNavegador a[href="#pecas"]')
  .addEventListener("click", () => {
    filtrarProdutos("todos");
  });

$("modalTamanhos").addEventListener("click", e => {
  const b = e.target.closest(".pilula");
  if (!b) return;
  tamanhoAtual = b.dataset.t;
  qtdAtual = Math.min(qtdAtual, maxAtual());
  atualizarModal();
});

$("modalMais").addEventListener("click", () => { qtdAtual = Math.min(maxAtual(), qtdAtual + 1); atualizarModal(); });
$("modalMenos").addEventListener("click", () => { qtdAtual = Math.max(1, qtdAtual - 1); atualizarModal(); });

$("modalAcao").addEventListener("click", () => {
  if (modoAtual === "comprar") {
    abrirWhatsApp([{ codigo: codigoAtual, tamanho: tamanhoAtual, qtd: qtdAtual }]);
    fecharModal();
  } else {
    adicionarNaSacola(codigoAtual, tamanhoAtual, qtdAtual);
    animarContador();
    $("modalConteudo").hidden = true;
    $("modalConfirma").hidden = false;
    gsap.from($("modalConfirma"), { y: 20, opacity: 0, duration: 0.3 });
  }
});

$("modalFechar").addEventListener("click", fecharModal);
$("confContinuar").addEventListener("click", fecharModal);
$("modalFundo").addEventListener("click", e => { if (e.target === $("modalFundo")) fecharModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("modalFundo").hidden) fecharModal(); });

/* ========== CATÁLOGO ========== */
// Cria os cards a partir dos dados: o HTML não tem mais peças escritas à mão.
function desenharCatalogo() {
  const grade = document.querySelector(".gridPecas");
  const pecas = Object.values(PRODUTOS);
  if (!pecas.length) { grade.innerHTML = "<p>Nenhuma peça disponível no momento.</p>"; return; }
  grade.innerHTML = pecas.map(p => `
    <div class="cardIndividual" data-codigo="${p.codigo}" data-categoria="${p.categoria}">
            <div class="fotoPeca"><img src="${p.img}" alt="${p.nome}">${htmlSeloPromocao(p)}</div>
      <div>
        <h4 class="tituloPeca">${p.nome}</h4>
        <div class="cardAlinha">
                   ${htmlPreco(p)}
          <div class="alinhamentoTamanho">${p.tamanhos.map(t => `<p>${t}</p>`).join("")}</div>
        </div>
      </div>
      <div class="botaoPeca">
        ${p.esgotado
      ? `<button class="botaocorDois" disabled>Esgotado</button>`
      : `<button class="botaocorUm" data-acao="comprar"><i class="bi bi-basket2-fill"></i> Comprar agora</button>
             <button class="botaocorDois" data-acao="sacola"><i class="bi bi-bag-plus-fill"></i> Adicionar à sacola</button>`}
      </div>
    </div>`).join("");
}

// Delegação: UM ouvinte na grade vale pros cards atuais e futuros.
document.querySelector(".gridPecas").addEventListener("click", e => {
  const botao = e.target.closest("button[data-acao]");
  if (!botao) return;
  abrirModal(botao.closest(".cardIndividual").dataset.codigo, botao.dataset.acao);
});

(async function iniciar() {
  await carregarProdutos();
  desenharCatalogo();
  if (window.iniciarCarrossel) iniciarCarrossel();
  if (filtroAtual !== "todos") {
    filtrarProdutos(filtroAtual, false);
  }
})();