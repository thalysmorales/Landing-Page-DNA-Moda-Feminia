/* busca-categoria.js - busca digitada por categoria (index e sacola)
   Tudo em um arquivo só: cria o datalist, o aviso e o CSS sozinho. */
(function () {
  const CATEGORIAS = {
    "vestidos":      { nome: "Vestidos",        apelidos: ["vestido", "vestidos"] },
    "conjuntos":     { nome: "Conjuntos",       apelidos: ["conjunto", "conjuntos"] },
    "blusas":        { nome: "Blusas",          apelidos: ["blusa", "blusas"] },
    "macacoes":      { nome: "Macacões",        apelidos: ["macacao", "macacoes"] },
    "calcas-shorts": { nome: "Calças & Shorts", apelidos: ["calca", "calcas", "short", "shorts", "calcas & shorts", "calcas e shorts", "calcas shorts"] },
    "saias":         { nome: "Saias",           apelidos: ["saia", "saias"] }
  };
  const MSG_INEXISTENTE = "Não temos essa categoria cadastrada.";

  const campo = document.querySelector(".busca input");
  if (!campo) return;
  const caixa = campo.closest(".busca");
  const naIndex = !!document.getElementById("estadoCatalogo");   // só a index tem o catálogo

  /* ---------- Monta o que faltava no HTML ---------- */
  campo.id = "buscaCategoria";
  campo.setAttribute("autocomplete", "off");
  campo.setAttribute("aria-label", "Buscar por categoria");
  campo.setAttribute("role", "combobox");
  campo.setAttribute("aria-expanded", "false");
  campo.setAttribute("aria-controls", "listaBusca");

  // Lista de sugestões própria (no lugar do datalist nativo)
  const lista = document.createElement("ul");
  lista.className = "listaBusca";
  lista.id = "listaBusca";
  lista.setAttribute("role", "listbox");
  lista.hidden = true;
  caixa.appendChild(lista);

  const aviso = document.createElement("p");
  aviso.className = "buscaAviso";
  aviso.hidden = true;
  aviso.setAttribute("aria-live", "polite");
  caixa.appendChild(aviso);

  const estilo = document.createElement("style");
  estilo.textContent = `
    .buscaAviso{position:absolute;top:calc(100% + .35rem);left:0;z-index:1100;margin:0;
      padding:.4rem .8rem;white-space:nowrap;font-size:.8rem;color:#750D2C;
      background:#FFFFFF;border:1px solid rgba(117,13,44,.25);border-radius:1rem}

    .listaBusca{position:absolute;top:calc(100% + .35rem);left:0;z-index:1100;
      min-width:100%;width:max-content;max-width:16rem;margin:0;padding:.25rem 0;
      list-style:none;background:#FFFFFF;border:1px solid rgba(117,13,44,.22);
      border-radius:1rem;box-shadow:0 8px 20px rgba(117,13,44,.10);overflow:hidden}

    .listaBusca li{padding:.6rem 1rem;font-size:.9rem;color:#2B1B24;cursor:pointer;
      border-bottom:1px solid rgba(117,13,44,.12);transition:background .15s ease}

    .listaBusca li:last-child{border-bottom:none}

    .listaBusca li:hover,
    .listaBusca li.ativa{background:rgba(117,13,44,.06);color:#750D2C}`;
  document.head.appendChild(estilo);

  /* ---------- Lógica de busca ---------- */
  // "  MacacÃO " -> "macacao"
  const normalizar = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  // null = campo vazio | [] = não existe | [slug] = achou | [a, b...] = ainda ambíguo
  function acharCategorias(texto) {
    const termo = normalizar(texto);
    if (!termo) return null;
    return Object.keys(CATEGORIAS).filter(slug =>
      CATEGORIAS[slug].apelidos.some(a => a.startsWith(termo)));
  }

    /* ---------- Lista de sugestões ---------- */
  let itemAtivo = -1;

  function fecharLista() {
    lista.hidden = true;
    itemAtivo = -1;
    campo.setAttribute("aria-expanded", "false");
  }

  // Mostra as categorias que combinam com o que foi digitado (campo vazio: mostra todas)
  function abrirLista() {
    const achadas = acharCategorias(campo.value);
    const slugs = achadas === null ? Object.keys(CATEGORIAS) : achadas;
    if (!slugs.length) { fecharLista(); return; }
    lista.innerHTML = slugs.map(s =>
      `<li role="option" data-nome="${CATEGORIAS[s].nome}">${CATEGORIAS[s].nome}</li>`).join("");
    itemAtivo = -1;
    lista.hidden = false;
    campo.setAttribute("aria-expanded", "true");
  }

  function escolher(nome) {
    campo.value = nome;
    fecharLista();
    campo.dispatchEvent(new Event("input"));   // dispara a busca normal
  }

  function moverSelecao(passo) {
    const itens = [...lista.children];
    if (!itens.length) return;
    itemAtivo = (itemAtivo + passo + itens.length) % itens.length;
    itens.forEach((li, i) => li.classList.toggle("ativa", i === itemAtivo));
  }

  campo.addEventListener("focus", abrirLista);
  campo.addEventListener("input", abrirLista);

  lista.addEventListener("mousedown", e => e.preventDefault());   // não tira o foco do campo
  lista.addEventListener("click", e => {
    const li = e.target.closest("li");
    if (li) escolher(li.dataset.nome);
  });

  campo.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); if (lista.hidden) abrirLista(); moverSelecao(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); moverSelecao(-1); }
    else if (e.key === "Enter" && itemAtivo >= 0) { e.preventDefault(); escolher(lista.children[itemAtivo].dataset.nome); }
    else if (e.key === "Escape") fecharLista();
  });

  // Clicou fora da busca: fecha
  document.addEventListener("click", e => { if (!e.target.closest(".busca")) fecharLista(); });

  /* ===== SACOLA: categoria válida leva para a index já filtrada ===== */
  if (!naIndex) {
    let t;
    campo.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const achadas = acharCategorias(campo.value);
        aviso.hidden = true;
        if (achadas === null || achadas.length > 1) return;
        if (achadas.length === 0) { aviso.textContent = MSG_INEXISTENTE; aviso.hidden = false; return; }
        window.location.href = `index.html?categoria=${achadas[0]}`;
      }, 250);
    });
    return;
  }

  /* ===== INDEX ===== */
  // Usa a filtrarProdutos() que já existe no interactive.js (as setas continuam iguais)
  const filtrar = (slug, rolar) => { if (typeof window.filtrarProdutos === "function") window.filtrarProdutos(slug, rolar); };
  let atual = null;   // categoria filtrada pela busca agora

  function mostrarInexistente() {
    atual = null;
    document.querySelectorAll(".cardIndividual").forEach(c => { c.style.display = "none"; });
    const estado = document.getElementById("estadoCatalogo");
    estado.hidden = false;
    estado.innerHTML = `<p class="mensagemCatalogoVazio">${MSG_INEXISTENTE}</p>
      <button type="button" data-ver-todos>Ver todos os modelos</button>`;
  }

  function aplicarBusca() {
    const achadas = acharCategorias(campo.value);
    if (achadas === null) {                         // apagou tudo: mostra tudo de novo
      if (atual !== null || document.querySelector(".cardIndividual[style*='none']")) filtrar("todos", false);
      atual = null;
      return;
    }
    if (achadas.length === 0) { mostrarInexistente(); return; }
    if (achadas.length > 1) return;                 // ambíguo: espera mais letras
    if (achadas[0] !== atual) { atual = achadas[0]; filtrar(atual, true); }
  }

  let t;
  campo.addEventListener("input", () => { clearTimeout(t); t = setTimeout(aplicarBusca, 250); });

  // Mantém o campo em sincronia com os outros jeitos de filtrar
  document.addEventListener("click", e => {
    const seta = e.target.closest("[data-filtro]");
    if (seta) { atual = seta.dataset.filtro; campo.value = CATEGORIAS[atual]?.nome || ""; return; }
    if (e.target.closest("[data-ver-todos]") || e.target.closest('.linksNavegador a[href="#pecas"]')) {
      atual = null; campo.value = "";
    }
  });

  // Veio da sacola com ?categoria=vestidos: espera as peças aparecerem e filtra
  const slug = new URLSearchParams(location.search).get("categoria");
  if (slug && CATEGORIAS[slug]) {
    history.replaceState(null, "", location.pathname);     // limpa o ?categoria= da barra
    const grade = document.querySelector(".gridPecas");
    const obs = new MutationObserver(aplicarParametro);
    function aplicarParametro() {
      if (!grade.querySelector(".cardIndividual")) return;  // catálogo ainda não chegou
      obs.disconnect();
      atual = slug;
      campo.value = CATEGORIAS[slug].nome;
      filtrar(slug, true);
    }
    obs.observe(grade, { childList: true });
    aplicarParametro();
  }
})();