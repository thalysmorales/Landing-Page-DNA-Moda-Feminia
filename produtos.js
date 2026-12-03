/* ============================================================
   produtos.js  -  busca as peças no FIRESTORE (versão final)

   É um "módulo" (type="module"), então para os outros arquivos
   (sacola.js, interactive.js, sacola-pagina.js) enxergarem estas
   coisas, penduramos elas no "window" no final do arquivo.
   Esses outros arquivos NÃO mudam.

   NOVIDADES DESTA VERSÃO (marcadas com "NOVO"):
   - promoção: o preço que o resto do site usa já vem com o desconto
   - criadoEm: data de cadastro (usada pelo carrossel das 5 últimas)
   - tamanhos sempre na ordem P, M, G
   - htmlPreco() e htmlSeloPromocao(): o "desenho" do preço e do selo
   ============================================================ */
import { db, collection, query, where, getDocs } from "./firebase-config.js";

// Cache que o site lê: { "001": { nome, preco, tamanhos, estoque, img... } }
const PRODUTOS = {};

// NOVO: ordem fixa dos tamanhos (o Firestore devolve em ordem alfabética: G, M, P)
const ORDEM_TAMANHOS = ["P", "M", "G"];
const posicaoDoTamanho = t => {
  const i = ORDEM_TAMANHOS.indexOf(t);
  return i === -1 ? 99 : i;
};

// Busca no banco SÓ as peças ativas (ativo == true).
// A regra do Firestore também exige isso: quem não é a dona só enxerga
// peças ativas, então uma peça "oculta" nunca chega ao cliente.
async function buscarProdutosDoBanco() {
  const consulta = query(collection(db, "produtos"), where("ativo", "==", true));
  const resposta = await getDocs(consulta);
  // d.id é o código da peça ("001"); d.data() são os campos
  return resposta.docs.map(d => ({ ...d.data(), codigo: d.id }));
}

// Traduz o formato do BANCO para o que modal e sacola usam.
// Tamanhos disponíveis = os que têm estoque maior que zero.
function converter(doc) {
  const estoque = doc.estoque || {};
  const tamanhos = Object.keys(estoque)
    .filter(t => estoque[t] > 0)
    .sort((a, b) => posicaoDoTamanho(a) - posicaoDoTamanho(b));      // NOVO: P, M, G
  const fotos = doc.fotos || [];

  // NOVO: promoção. Só vale se estiver marcada E o valor promocional for menor que o normal.
  const precoNormal = Number(doc.preco) || 0;
  const precoPromo = Number(doc.precoPromocional) || 0;
  const promocao = doc.emPromocao === true && precoPromo > 0 && precoPromo < precoNormal;

  return {
    codigo: doc.codigo, nome: doc.nome, categoria: doc.categoria,
    // "preco" é o valor que o modal, a sacola e o WhatsApp usam. Com promoção,
    // já é o valor promocional: por isso esses arquivos não precisaram mudar.
    preco: promocao ? precoPromo : precoNormal,
    precoOriginal: precoNormal,                                      // NOVO
    promocao,                                                        // NOVO
    criadoEm: doc.criadoEm?.toMillis ? doc.criadoEm.toMillis() : 0,  // NOVO: data de cadastro
    estoque, tamanhos, img: fotos[0] || "", fotos,
    esgotado: tamanhos.length === 0
  };
}

async function carregarProdutos() {
  try {
    const docs = await buscarProdutosDoBanco();
    docs.forEach(d => { PRODUTOS[d.codigo] = converter(d); });
  } catch (erro) {
    // Sem internet ou regra bloqueando: o catálogo mostra "nenhuma peça"
    console.error("Não foi possível carregar as peças:", erro);
  }
}

/* NOVO: como o preço aparece no card e no carrossel.
   Sem promoção devolve o MESMO <p> de sempre (nada muda no visual).
   Com promoção: valor antigo riscado em cima e o promocional embaixo. */
function htmlPreco(p) {
  if (!p.promocao) return `<p>${formatarPreco(p.preco)}</p>`;
  return `<div class="blocoPreco">
            <s class="precoAntigo">${formatarPreco(p.precoOriginal)}</s>
            <p class="precoPromo">${formatarPreco(p.preco)}</p>
          </div>`;
}

/* NOVO: a "figurinha" de promoção que fica em cima da foto */
function htmlSeloPromocao(p) {
  return p.promocao ? `<span class="seloPromocao"><i class="bi bi-tag-fill"></i> Promoção</span>` : "";
}

window.PRODUTOS = PRODUTOS;
window.carregarProdutos = carregarProdutos;
window.htmlPreco = htmlPreco;                  // NOVO
window.htmlSeloPromocao = htmlSeloPromocao;    // NOVO
