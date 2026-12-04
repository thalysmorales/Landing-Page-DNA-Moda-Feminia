# DNA Moda Feminina

Landing page e catálogo online da **DNA Moda Feminina**, loja de moda feminina de Patos de Minas - MG. A cliente escolhe as peças, monta a sacola e finaliza o pedido pelo WhatsApp. Enviamos para todo o Brasil.

🔗 **Site:** https://landing-page-dna-moda-feminia.pages.dev/

---

## Funcionalidades

- **Catálogo dinâmico:** as peças vêm do Firebase Firestore (somente as marcadas como ativas).
- **Carrossel** com as 5 últimas peças cadastradas.
- **Filtro por categoria:** pelas setas dos cards ou pelo campo de busca digitado.
- **Busca por categoria:** filtra sem apertar Enter, aceita singular/plural e texto sem acento. Se a categoria não existir, mostra "Não temos essa categoria cadastrada."
- **Busca integrada à sacola:** pesquisar na página da sacola leva para a página inicial já filtrada (`index.html?categoria=...`).
- **Modal da peça:** escolha de tamanho e quantidade, respeitando o estoque.
- **Sacola** salva no navegador (`localStorage`), com edição de tamanho e quantidade.
- **Pedido pelo WhatsApp:** a mensagem sai pronta com peças, tamanhos, quantidades e total.
- **Promoções:** selo "Promoção" e preço antigo riscado.
- **Painel administrativo** com login para cadastrar, editar, ocultar e excluir peças e controlar o estoque.
- **Responsivo**, com menu hambúrguer no celular.
- **SEO:** meta tags, Open Graph, dados estruturados (schema.org), `robots.txt` e `sitemap.xml`.

## Tecnologias

- HTML, CSS e JavaScript puro
- [Firebase](https://firebase.google.com/) (Firestore e Authentication)
- [Cloudinary](https://cloudinary.com/) (upload das fotos)
- [GSAP](https://gsap.com/) (rolagem suave e animações)
- [Bootstrap Icons](https://icons.getbootstrap.com/) e Google Fonts (Inter)
- [Cloudflare Pages](https://pages.cloudflare.com/) (hospedagem)

## Estrutura do projeto

```
├── index.html            # página inicial: início, categorias, peças e sobre
├── sacola.html           # página da sacola
├── styles.css            # estilos de todas as páginas
├── produtos.js           # busca as peças no Firestore e prepara os dados
├── interactive.js        # menu, catálogo, filtro de categorias e modal
├── carrossel.js          # carrossel das últimas peças
├── busca-categoria.js    # busca digitada por categoria (index e sacola)
├── sacola.js             # lógica da sacola, WhatsApp e menu hambúrguer
├── sacola-pagina.js      # desenha a sacola a partir do localStorage
├── firebase-config.js    # único arquivo que conecta ao Firebase
├── robots.txt
├── sitemap.xml
└── img/                  # logos e imagens do site
```

## Como funciona a busca por categoria

O arquivo `busca-categoria.js` cria sozinho a lista de sugestões e a mensagem de erro, então o HTML só precisa do campo simples:

```html
<div class="busca">
    <i class="bi bi-search"></i>
    <input type="text" placeholder="Buscar por Categoria...">
</div>
```

Para adicionar uma categoria nova:

1. Inclua o card com a seta (`data-filtro="slug"`) no `index.html`.
2. Inclua a categoria no objeto `CATEGORIAS` no topo do `busca-categoria.js`, com o nome exibido e as palavras que a cliente pode digitar.
3. Use o mesmo `slug` no campo "categoria" da peça cadastrada no painel.



## Configuração

| O quê | Onde |
|---|---|
| Número do WhatsApp da loja | constante `NUMERO_LOJA` em `sacola.js` (formato `55` + DDD + número) |
| Projeto Firebase | `firebase-config.js` |
| Cloudinary (nome da conta e preset) | constantes no código do painel administrativo |
| URL do site (SEO) | `canonical`, Open Graph, `robots.txt` e `sitemap.xml` |

> A configuração do Firebase não é segredo: quem protege os dados são as **regras do Firestore**. Mantenha as regras configuradas para que visitantes só leiam peças ativas e apenas a dona possa escrever.

## Deploy

O site é publicado no Cloudflare Pages, conectado a este repositório. Cada `push` na branch principal gera um novo deploy automaticamente.

## Autoria

- **Loja:** DNA Moda Feminina, Dayana Aparecida Silva
- **Desenvolvimento:** [Thalys Morales](https://moralesthalys-portfolio.netlify.app/)