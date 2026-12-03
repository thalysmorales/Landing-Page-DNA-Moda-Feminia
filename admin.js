
import {
    auth, db,
    collection, getDocs, doc, setDoc, updateDoc, deleteDoc,
    increment, serverTimestamp,
    signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "./firebase-config.js";

const $ = id => document.getElementById(id);
const TAMANHOS = ["P", "M", "G"];
let catalogo = [];   // cópia local das peças (pra tela atualizar rápido)

// NOVO: controle da edição
let editando = null;     // código da peça que está sendo editada (null = cadastrando uma nova)
let fotosAtuais = [];    // links das fotos que a peça já tem (só usado na edição)

// Peças de exemplo: o botão "Cadastrar peças de exemplo" grava estas no banco
const EXEMPLOS = [
  {
    codigo: "001", nome: "Conjunto Preto", preco: 100, categoria: "conjuntos", cor: "preto",
    estoque: { P: 2, M: 3, G: 1 }, fotos: ["img/conjuntoPreto.png"], ativo: true
  },
  {
    codigo: "002", nome: "Conjunto Marrom", preco: 100, categoria: "conjuntos", cor: "marrom",
    estoque: { P: 1, M: 0, G: 2 }, fotos: ["img/conjuntoMarrom.png"], ativo: true
  },
  {
    codigo: "003", nome: "Vestido Azul", preco: 100, categoria: "vestidos", cor: "azul",
    estoque: { P: 0, M: 0, G: 0 }, fotos: ["img/vestidoAzul.png"], ativo: true
  }
];

// Impede que um nome com "<" ou "&" quebre o HTML
function escapar(t) {
  return String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function formatar(v) { return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }

function avisar(msg) {
  $("aviso").textContent = msg; $("aviso").hidden = false;
  setTimeout(() => { $("aviso").hidden = true; }, 3000);
}

/* ================= LOGIN (Firebase Authentication) ================= */

// O Firebase avisa SOZINHO quando alguém entra ou sai (e lembra do login
// mesmo se a página for recarregada). Por isso a tela é decidida aqui.
onAuthStateChanged(auth, usuario => {
  $("telaLogin").hidden = !!usuario;
  $("telaPainel").hidden = !usuario;
  if (usuario) carregarCatalogo();
});

function mensagemDeErro(erro) {
  switch (erro.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "E-mail ou senha incorretos. Confira e tente de novo.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Espere alguns minutos e tente de novo.";
    case "auth/network-request-failed":
      return "Sem conexão com a internet.";
    default:
      return "Não foi possível entrar (" + erro.code + ").";
  }
}

$("formLogin").addEventListener("submit", async e => {
  e.preventDefault();                       // impede a página de recarregar
  $("btnEntrar").disabled = true;
  try {
    await signInWithEmailAndPassword(auth, $("loginEmail").value.trim(), $("loginSenha").value);
    $("loginErro").hidden = true;
  } catch (erro) {
    $("loginErro").textContent = mensagemDeErro(erro);
    $("loginErro").hidden = false;
  }
  $("loginSenha").value = "";
  $("btnEntrar").disabled = false;
});
$("btnSair").addEventListener("click", () => signOut(auth));

/* ================= ABAS ================= */
// NOVO: virou função para poder ser chamada também pelo botão "Editar"
function mostrarAba(nome) {
  document.querySelectorAll(".aba").forEach(x => x.classList.toggle("ativa", x.dataset.aba === nome));
  $("abaPecas").hidden = nome !== "pecas";
  $("abaCadastro").hidden = nome !== "cadastro";
}
document.querySelectorAll(".aba").forEach(b => b.addEventListener("click", () => mostrarAba(b.dataset.aba)));

/* ================= LISTA, BUSCA E ESTOQUE ================= */
async function carregarCatalogo() {
  try {
    const resposta = await getDocs(collection(db, "produtos"));   // a dona lê TODAS (ativas e ocultas)
    catalogo = resposta.docs.map(d => ({ ...d.data(), codigo: d.id }));
    catalogo.sort((a, b) => a.codigo.localeCompare(b.codigo));
    desenharLista();
    atualizarCodigoNovo();
  } catch (erro) {
    console.error(erro);
    avisar("Não consegui carregar as peças. Confira as regras do Firestore.");
  }
}

function desenharLista() {
  $("semPecas").hidden = catalogo.length > 0;
  const termo = $("busca").value.trim().toLowerCase();
  const pecas = catalogo.filter(p =>
    !termo || p.codigo.includes(termo) || p.nome.toLowerCase().includes(termo));

  if (!pecas.length) {
    $("listaPecas").innerHTML = catalogo.length ? '<p class="vazio">Nenhuma peça encontrada.</p>' : "";
    return;
  }

  $("listaPecas").innerHTML = pecas.map(p => {
    // NOVO: a peça está em promoção de verdade?
    const emPromo = p.emPromocao === true && p.precoPromocional > 0 && p.precoPromocional < p.preco;
    return `
    <article class="cartao peca ${p.ativo ? "" : "oculta"}" data-cod="${p.codigo}">
      <img src="${p.fotos?.[0] || ""}" alt="${escapar(p.nome)}">
      <div class="dados">
        <strong>${escapar(p.nome)}</strong>
        <span>Código ${p.codigo} · ${emPromo
          ? `<s>${formatar(p.preco)}</s> <b class="valorPromo">${formatar(p.precoPromocional)}</b> <em class="etiquetaPromo">Promoção</em>`
          : formatar(p.preco)}</span>
        <div class="estoques">
          ${TAMANHOS.map(t => `
            <div class="est">
              <span>${t}</span>
              <button data-acao="menos" data-t="${t}" aria-label="Baixar 1 do tamanho ${t}">−</button>
              <b>${p.estoque?.[t] || 0}</b>
              <button data-acao="mais" data-t="${t}" aria-label="Somar 1 no tamanho ${t}">+</button>
            </div>`).join("")}
        </div>
      </div>
      <div class="lado">
        <button class="btn" data-acao="editar">Editar</button>
        <button class="btn contorno" data-acao="ativo">${p.ativo ? "Ocultar do site" : "Mostrar no site"}</button>
        <button class="btn perigo" data-acao="excluir">Excluir</button>
      </div>
    </article>`;
  }).join("");
}

$("busca").addEventListener("input", desenharLista);

// Delegação: um ouvinte cuida de todos os botões de todas as peças
$("listaPecas").addEventListener("click", async e => {
  const b = e.target.closest("button[data-acao]");
  if (!b) return;
  const p = catalogo.find(x => x.codigo === b.closest(".peca").dataset.cod);

  // NOVO: "Editar" não precisa falar com o banco, só preenche o formulário
  if (b.dataset.acao === "editar") { iniciarEdicao(p); return; }

  const t = b.dataset.t;
  const documento = doc(db, "produtos", p.codigo);

  try {
    if (b.dataset.acao === "menos") {
      if ((p.estoque?.[t] || 0) <= 0) return;                    // não deixa ficar negativo
      // increment(-1): o próprio servidor subtrai, sem risco de dois cliques se atropelarem
      await updateDoc(documento, { [`estoque.${t}`]: increment(-1) });
      p.estoque[t]--;
    }
    if (b.dataset.acao === "mais") {
      await updateDoc(documento, { [`estoque.${t}`]: increment(1) });
      p.estoque[t] = (p.estoque[t] || 0) + 1;
    }
    if (b.dataset.acao === "ativo") {
      await updateDoc(documento, { ativo: !p.ativo });
      p.ativo = !p.ativo;
    }
    if (b.dataset.acao === "excluir") {
      if (!confirm(`Excluir "${p.nome}" de vez? Se só quer esconder, use "Ocultar do site".`)) return;
      await deleteDoc(documento);
      catalogo = catalogo.filter(x => x !== p);
      if (editando === p.codigo) sairDaEdicao();                 // NOVO: não deixa editar uma peça que sumiu
    }
    desenharLista();
    atualizarCodigoNovo();
  } catch (erro) {
    console.error(erro);
    avisar("Não foi possível salvar. Tente de novo.");
  }
});

// Botão que aparece quando o banco está vazio
$("btnExemplos").addEventListener("click", async () => {
  try {
    for (const ex of EXEMPLOS) await setDoc(doc(db, "produtos", ex.codigo), { ...ex, criadoEm: serverTimestamp() });
    await carregarCatalogo();
    avisar("Peças de exemplo cadastradas.");
  } catch (erro) {
    console.error(erro);
    avisar("Não foi possível cadastrar. Confira as regras do Firestore.");
  }
});

/* ================= CADASTRO / EDIÇÃO ================= */
function proximoCodigo() {
  const maior = catalogo.reduce((m, p) => Math.max(m, parseInt(p.codigo, 10) || 0), 0);
  return String(maior + 1).padStart(3, "0");                     // 9 -> "010"
}
function atualizarCodigoNovo() { $("codigoNovo").textContent = proximoCodigo(); }

function mostrarErro(m) { $("cadErro").textContent = m; $("cadErro").hidden = !m; }

/* ---------- NOVO: promoção ---------- */
// Mostra o campo "Valor promocional" só quando a caixinha está marcada
function alternarPromo() {
  const marcada = $("fPromo").checked;
  $("blocoPromo").hidden = !marcada;
  if (!marcada) $("fPrecoPromo").value = "";
}
$("fPromo").addEventListener("change", alternarPromo);

/* ---------- NOVO: edição ---------- */
// Ajusta textos e botões conforme esteja editando ou cadastrando
function modoFormulario() {
  const edicao = editando !== null;
  $("infoNova").hidden = edicao;
  $("infoEdicao").hidden = !edicao;
  $("codigoEdicao").textContent = editando || "";
  $("btnSalvar").textContent = edicao ? "Salvar alterações" : "Salvar peça";
  $("btnCancelarEdicao").hidden = !edicao;
}

// Desenha as miniaturas das fotos atuais (com o × de remover)
function desenharFotosAtuais() {
  $("blocoFotosAtuais").hidden = fotosAtuais.length === 0;
  $("fotosAtuais").innerHTML = fotosAtuais.map((url, i) => `
    <div class="fotoAtual">
      <img src="${url}" alt="Foto ${i + 1} da peça">
      <button type="button" data-remover-foto="${i}" aria-label="Remover foto ${i + 1}">×</button>
    </div>`).join("");
}
$("fotosAtuais").addEventListener("click", e => {
  const botao = e.target.closest("[data-remover-foto]");
  if (!botao) return;
  fotosAtuais.splice(Number(botao.dataset.removerFoto), 1);
  desenharFotosAtuais();
});

// Esvazia o formulário. "manterCategoria" é usado depois de cadastrar uma peça nova
// (como antes: a categoria fica escolhida para cadastrar várias da mesma categoria).
function limparFormulario(manterCategoria = false) {
  ["fNome", "fPreco", "fCor", "fPrecoPromo", "fArquivos"].forEach(id => { $(id).value = ""; });
  TAMANHOS.forEach(t => { $("f" + t).value = 0; });
  if (!manterCategoria) $("fCategoria").selectedIndex = 0;
  $("fPromo").checked = false;
  alternarPromo();
  fotosAtuais = [];
  desenharFotosAtuais();
}

// Clicou em "Editar" numa peça da lista: preenche o formulário com os dados dela
function iniciarEdicao(p) {
  editando = p.codigo;
  mostrarErro("");
  limparFormulario();
  $("fNome").value = p.nome || "";
  $("fPreco").value = p.preco ?? "";
  if ([...$("fCategoria").options].some(o => o.value === p.categoria)) $("fCategoria").value = p.categoria;
  $("fCor").value = p.cor || "";
  TAMANHOS.forEach(t => { $("f" + t).value = p.estoque?.[t] || 0; });

  const emPromo = p.emPromocao === true && p.precoPromocional > 0;
  $("fPromo").checked = emPromo;
  alternarPromo();
  if (emPromo) $("fPrecoPromo").value = p.precoPromocional;

  fotosAtuais = [...(p.fotos || [])];
  desenharFotosAtuais();
  modoFormulario();
  mostrarAba("cadastro");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function sairDaEdicao() {
  editando = null;
  limparFormulario();
  modoFormulario();
  mostrarErro("");
}
$("btnCancelarEdicao").addEventListener("click", () => { sairDaEdicao(); mostrarAba("pecas"); });

// Reduz a foto no navegador ANTES de enviar: foto de celular tem ~4000px,
// o site só precisa de ~900px. Fica leve e carrega rápido.
function reduzirImagem(arquivo, larguraMax = 900, qualidade = 0.75) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(arquivo);
    img.onload = () => {
      const escala = Math.min(1, larguraMax / img.width);
      const tela = document.createElement("canvas");
      tela.width = Math.round(img.width * escala);
      tela.height = Math.round(img.height * escala);
      tela.getContext("2d").drawImage(img, 0, 0, tela.width, tela.height);
      URL.revokeObjectURL(url);
      tela.toBlob(blob => blob ? resolve(blob) : reject(new Error("Falha ao reduzir a imagem")), "image/jpeg", qualidade);
    };
    img.onerror = () => reject(new Error("Arquivo de imagem inválido"));
    img.src = url;
  });
}

// Envia 1 foto pro Storage e devolve o link público dela
/*Cloudinary*/

/* ==========================================
   CONFIGURAÇÃO DO CLOUDINARY
   Preencher depois de criar a conta.
========================================== */

const CLOUDINARY_CLOUD_NAME = "sjcezr2t";
const CLOUDINARY_UPLOAD_PRESET = "dnamoda";

/* ==========================================
   ENVIO DA FOTO
========================================== */

async function enviarFoto(arquivo, codigo, i) {

  // Continua utilizando sua redução de imagem.
  const blob = await reduzirImagem(arquivo);

  // Prepara os dados para enviar ao Cloudinary.
  const formulario = new FormData();

  formulario.append("file", blob);
  formulario.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  formulario.append("folder", "dna-moda/produtos");

  // Permite interromper a requisição se demorar demais.
  const controle = new AbortController();

  const limite = setTimeout(() => {
    controle.abort();
  }, 20000);

  try {

    const resposta = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: formulario,
        signal: controle.signal
      }
    );

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        resultado.error?.message || "Falha no envio da imagem."
      );
    }

    if (!resultado.secure_url) {
      throw new Error("O Cloudinary não retornou o link da imagem.");
    }

    // Devolve o link HTTPS para salvar no Firestore.
    return resultado.secure_url;

  } catch (erro) {

    if (erro.name === "AbortError") {
      throw new Error("O envio demorou demais. Tente novamente.");
    }

    throw erro;

  } finally {

    clearTimeout(limite);

  }
}

$("btnSalvar").addEventListener("click", async () => {
  const nome = $("fNome").value.trim();
  const preco = parseFloat($("fPreco").value);
  const arquivos = [...$("fArquivos").files];
  // NOVO: promoção e fotos que a peça já tinha (na edição)
  const emPromocao = $("fPromo").checked;
  const precoPromo = parseFloat($("fPrecoPromo").value);
  const totalFotos = fotosAtuais.length + arquivos.length;

  if (!nome) return mostrarErro("Digite o nome da peça.");
  if (!(preco > 0)) return mostrarErro("Digite um preço maior que zero.");
  if (emPromocao && !(precoPromo > 0)) return mostrarErro("Digite o valor promocional.");
  if (emPromocao && precoPromo >= preco) return mostrarErro("O valor promocional precisa ser menor que o preço normal.");
  if (totalFotos === 0) return mostrarErro("Coloque pelo menos 1 foto.");
  if (totalFotos > 4) return mostrarErro("O máximo é 4 fotos no total.");
  mostrarErro("");

  $("btnSalvar").disabled = true;
  $("btnSalvar").textContent = "Salvando...";
  try {
    // Editando: mantém o código da peça. Cadastrando: gera o próximo.
    const codigo = editando || proximoCodigo();
    const enviadas = [];
    for (let i = 0; i < arquivos.length; i++) enviadas.push(await enviarFoto(arquivos[i], codigo, i));

    const dados = {
      nome, preco,
      categoria: $("fCategoria").value,
      cor: $("fCor").value.trim().toLowerCase(),
      estoque: Object.fromEntries(
        TAMANHOS.map(t => [t, parseInt($("f" + t).value, 10) || 0])
      ),
      fotos: [
        ...fotosAtuais,        // as que ficaram (na edição) ...
        ...enviadas            // ... mais as novas
      ],
      emPromocao,                                     // NOVO
      precoPromocional: emPromocao ? precoPromo : null  // NOVO
    };

    if (editando) {
      // NOVO: EDIÇÃO. Só atualiza os campos acima: "ativo" e "criadoEm" ficam como estavam
      // (assim a peça não "volta a ser nova" no carrossel só porque foi editada).
      await updateDoc(doc(db, "produtos", codigo), dados);
      Object.assign(catalogo.find(x => x.codigo === codigo), dados);
      sairDaEdicao();
      mostrarAba("pecas");
      avisar("Alterações salvas!");
    } else {
      // O código vira o NOME do documento: "produtos/014"
      await setDoc(doc(db, "produtos", codigo), { ...dados, ativo: true, criadoEm: serverTimestamp() });
      catalogo.push({ ...dados, ativo: true, codigo });
      limparFormulario(true);
      avisar("Peça salva! Já aparece no site.");
    }
    desenharLista();
    atualizarCodigoNovo();
  } catch (erro) {
    console.error("Erro ao cadastrar peça:", erro);
    mostrarErro(erro.message || "Não foi possível salvar a peça.");
  }
  finally {
    $("btnSalvar").disabled = false;
    modoFormulario();      // devolve o texto certo do botão ("Salvar peça" ou "Salvar alterações")
  }
});
