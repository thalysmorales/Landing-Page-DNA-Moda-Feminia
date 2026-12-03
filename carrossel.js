/* ============================================================
   carrossel.js  -  carrossel "últimas peças" no início da página

   - Mostra as 5 peças cadastradas mais recentemente.
   - Só entram peças que têm algum tamanho disponível.
   - Troca sozinho a cada 5 segundos.
   - Pausa quando o mouse está em cima, ou quando a aba está escondida.
   - Bolinhas para escolher e arrastar o dedo/mouse para os lados.
   - Quem pediu "reduzir movimento" no aparelho não recebe a troca automática.

   Quem chama: o interactive.js, DEPOIS de carregar as peças:
       if (window.iniciarCarrossel) iniciarCarrossel();
   Tudo fica dentro de uma função "embrulho" ( (function(){ ... })() ) para
   os nomes aqui não esbarrarem nos nomes do interactive.js.
   ============================================================ */
(function () {
  const INTERVALO = 5000;   // 5 segundos
  const MAXIMO = 5;         // quantas peças entram

  // Impede que um nome com "<" ou "&" quebre o HTML
  const esc = t => String(t).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  window.iniciarCarrossel = function () {
    const caixa = document.getElementById("carrossel");
    if (!caixa || caixa.dataset.pronto) return;      // já montado? não monta de novo

    // 1) As 5 mais novas: ordena pela data de cadastro (a mais recente primeiro).
    //    Empate (cadastradas no mesmo segundo): o código maior vem antes.
    const pecas = Object.values(PRODUTOS)
      .filter(p => !p.esgotado && p.img)
      .sort((a, b) => (b.criadoEm - a.criadoEm) || b.codigo.localeCompare(a.codigo))
      .slice(0, MAXIMO);

    // Sem peças: não mexe em nada, a foto fixa do HTML continua lá.
    if (!pecas.length) return;

    // 2) Monta os slides (um por peça) e as bolinhas
    const slidesHtml = pecas.map((p, i) => `
      <div class="slideCarrossel" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${pecas.length}">
        <img src="${p.img}" alt="${esc(p.nome)}">
        ${htmlSeloPromocao(p)}
        <div class="legendaSlide">
          <h3 class="nomeSlide">${esc(p.nome)}</h3>
          <div class="linhaSlide">
            ${htmlPreco(p)}
            <div class="tamanhosSlide" aria-label="Tamanhos disponíveis">${p.tamanhos.map(t => `<span>${t}</span>`).join("")}</div>
          </div>
          <button type="button" class="btnCheio botaoSlide" data-codigo="${p.codigo}">Ver peça</button>
        </div>
      </div>`).join("");

    const pontosHtml = pecas.length > 1
      ? `<div class="pontosCarrossel">${pecas.map((p, i) =>
          `<button type="button" class="pontoCarrossel" data-ir="${i}" aria-label="Ver peça ${i + 1} de ${pecas.length}"></button>`
        ).join("")}</div>`
      : "";

    caixa.dataset.pronto = "1";
    caixa.innerHTML = slidesHtml + pontosHtml;
    caixa.setAttribute("aria-live", "off");   // não "narra" a cada troca automática

    const slides = [...caixa.querySelectorAll(".slideCarrossel")];
    const pontos = [...caixa.querySelectorAll(".pontoCarrossel")];
    const reduzirMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let atual = 0, relogio = null, pausado = false;

    // 3) Mostra o slide "i": o CSS faz a transição suave quando a classe "ativo" muda
    function mostrar(i) {
      atual = (i + slides.length) % slides.length;     // volta ao começo depois do último
      slides.forEach((s, n) => {
        s.classList.toggle("ativo", n === atual);
        s.setAttribute("aria-hidden", n !== atual);
      });
      pontos.forEach((p, n) => {
        p.classList.toggle("ativo", n === atual);
        if (n === atual) p.setAttribute("aria-current", "true"); else p.removeAttribute("aria-current");
      });
      agendar();                                        // cada troca reinicia os 5 segundos
    }

    // 4) Agenda a próxima troca automática
    function agendar() {
      clearTimeout(relogio);
      if (slides.length < 2 || reduzirMovimento || pausado) return;
      relogio = setTimeout(() => {
        if (document.hidden) agendar();                 // aba escondida: espera mais um ciclo
        else mostrar(atual + 1);
      }, INTERVALO);
    }

    // 5) Pausa com mouse ou teclado em cima
    const pausar = () => { pausado = true; clearTimeout(relogio); };
    const retomar = () => { pausado = false; agendar(); };
    caixa.addEventListener("mouseenter", pausar);
    caixa.addEventListener("mouseleave", retomar);
    caixa.addEventListener("focusin", pausar);
    caixa.addEventListener("focusout", retomar);

    // 6) Cliques: bolinhas e botão "Ver peça" (abre o MESMO modal do catálogo)
    caixa.addEventListener("click", e => {
      const ponto = e.target.closest("[data-ir]");
      if (ponto) { mostrar(Number(ponto.dataset.ir)); return; }
      const botao = e.target.closest(".botaoSlide");
      if (botao) abrirModal(botao.dataset.codigo, "sacola");
    });

    // 7) Arrastar para o lado (celular e mouse)
    let inicioX = null;
    caixa.addEventListener("pointerdown", e => { inicioX = e.clientX; });
    caixa.addEventListener("pointercancel", () => { inicioX = null; });
    caixa.addEventListener("pointerup", e => {
      if (inicioX === null) return;
      const dx = e.clientX - inicioX;
      inicioX = null;
      if (Math.abs(dx) > 50) mostrar(atual + (dx < 0 ? 1 : -1));
    });

    mostrar(0);
  };

  // Rede de segurança: se as peças já tiverem chegado antes deste arquivo carregar,
  // monta agora (normalmente quem chama é o interactive.js, e isto não faz nada).
  if (window.PRODUTOS && Object.keys(window.PRODUTOS).length) window.iniciarCarrossel();
})();
