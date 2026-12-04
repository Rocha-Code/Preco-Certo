// ===================================================================
// 1. SELEÇÃO DOS ELEMENTOS DA PÁGINA
// ===================================================================

// Pega o formulário de cadastro (o que tem a classe "form-cadastro")
const cadastroProduto = document.querySelector('.form-cadastro');

// Pega a <ul> onde os cards vão aparecer (id="catalogo-lista")
const listaCatalogo = document.querySelector('#catalogo-lista');

// Pega o parágrafo "Nenhum preço cadastrado ainda..." (id="catalogo-vazio")
const catalogoVazio = document.querySelector('#catalogo-vazio');

// Guarda o id do anúncio que está sendo editado (null = cadastro novo)
let idEditando = null;

// ===================================================================
// 2. FUNÇÕES UTILITÁRIAS (pequenas ajudantes usadas pelo resto do código)
// ===================================================================

// Lê a lista de produtos salva no navegador
function lerProdutos() {
    // localStorage.getItem('produtos') devolve um TEXTO (ou null se não existir)
    // JSON.parse transforma esse texto de volta em uma lista (array) de objetos
    // O "|| []" significa: se não houver nada salvo, use uma lista vazia
    return JSON.parse(localStorage.getItem('produtos')) || [];
}

// Transforma um número em preço formatado, ex.: 125 vira "R$ 125,00"
function formatarPreco(valor) {
    // Number(valor) converte o texto "125" no número 125
    // toLocaleString formata conforme o padrão brasileiro
    return Number(valor).toLocaleString('pt-BR', {
        style: 'currency',  // formato de moeda
        currency: 'BRL'     // moeda: Real brasileiro
    });
}

// Garante que o link do botão é seguro (só aceita http ou https)
function linkSeguro(texto) {
    try {
        // new URL(...) tenta interpretar o texto como um endereço válido
        // Se não for válido, ele lança um erro e o código pula para o "catch"
        const url = new URL(texto);

        // Se o endereço começa com http: ou https:, devolve o link completo;
        // caso contrário (ex.: "javascript:..."), devolve "#" (link que não vai a lugar nenhum)
        return (url.protocol === 'http:' || url.protocol === 'https:') ? url.href : '#';
    } catch {
        // Texto que não é um endereço válido também vira "#"
        return '#';
    }
}

// Cria um elemento HTML de forma resumida
// tag = tipo do elemento ('p', 'h3'...), classe = nome da classe CSS, texto = conteúdo
function criarElemento(tag, classe, texto) {
    const el = document.createElement(tag);       // cria o elemento (ainda solto, fora da página)
    if (classe) el.className = classe;            // se foi passada uma classe, aplica
    if (texto !== undefined) el.textContent = texto; // se foi passado um texto, coloca dentro
    return el;                                    // devolve o elemento pronto
}

// Devolve o usuário logado, ou null se ninguém entrou
function usuarioAtual() {
    return JSON.parse(sessionStorage.getItem('usuarioLogado'));
}

// Cria um código único para cada anúncio (usado depois para editar e excluir)
function gerarId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Encerra a sessão e volta para a página inicial
function sair() {
    sessionStorage.removeItem('usuarioLogado');
    window.location.href = 'index.html';
}

// Mostra ou esconde as áreas conforme o login
function aplicarAcesso() {
    const usuario = usuarioAtual();

    // Tudo com a classe "somente-logado" só aparece para quem entrou
    document.querySelectorAll('.somente-logado').forEach(function (el) {
        el.hidden = !usuario;
    });

    // O aviso "entre para ver" aparece só para quem NÃO entrou
    const aviso = document.querySelector('#aviso-login');
    if (aviso) aviso.hidden = Boolean(usuario);

    // Troca "Entrar / Cadastre-se" por "Olá, Nome / Sair"
    const areaHeader = document.querySelector('.header-buttons');
    if (areaHeader && usuario) {
        areaHeader.innerHTML = '';
        const saudacao = criarElemento('span', 'saudacao', 'Olá, ' + usuario.nome.split(' ')[0]);
        const btnSair = criarElemento('button', 'button-cadastrar', 'Sair');
        btnSair.type = 'button';
        btnSair.addEventListener('click', sair);
        areaHeader.append(saudacao, btnSair);
    }
}

// Exclui um anúncio, mas só se o usuário logado for o dono
function excluirProduto(id) {
    const usuario = usuarioAtual();
    if (!usuario) return;

    const produtos = lerProdutos();
    const alvo = produtos.find(function (p) {
        return p.id === id;
    });

    if (!alvo || alvo.dono !== usuario.email) {
        alert('Você só pode excluir os seus próprios anúncios.');
        return;
    }

    if (!confirm('Excluir o anúncio "' + alvo.produto + '"?')) return;

    // filter() fica com todos, menos o excluído
    const restantes = produtos.filter(function (p) {
        return p.id !== id;
    });

    localStorage.setItem('produtos', JSON.stringify(restantes));
    renderizarCatalogo();
    renderizarComparador();
    renderizarMeusPrecos();
}

// Começa a edição: guarda o id e abre o formulário preenchido
function editarProduto(id) {
    sessionStorage.setItem('editandoId', id);

    if (cadastroProduto) {
        // Já está na página com o formulário (index)
        iniciarEdicaoPendente();
    } else {
        // Está em "Meus preços": vai para o index, que preenche ao abrir
        window.location.href = 'index.html#cadastrar-produto';
    }
}

// Preenche o formulário com o anúncio que será editado
function iniciarEdicaoPendente() {
    if (!cadastroProduto) return;

    const id = sessionStorage.getItem('editandoId');
    if (!id) return;
    sessionStorage.removeItem('editandoId');

    const usuario = usuarioAtual();
    const p = lerProdutos().find(function (item) {
        return item.id === id;
    });

    // Só edita se existir e for do usuário logado
    if (!usuario || !p || p.dono !== usuario.email) return;

    document.querySelector('#produto').value = p.produto;
    document.querySelector('#categoria').value = p.categoria;
    document.querySelector('#preco').value = p.preco;
    document.querySelector('#estabelecimento').value = p.estabelecimento;
    document.querySelector('input[name="tipo-loja"][value="' + p.selecao + '"]').checked = true;
    document.querySelector('#link').value = p.link;
    document.querySelector('#imagem').value = p.imagem || '';

    idEditando = id;
    document.querySelector('.btn-cadastrar').textContent = 'Salvar alterações';
    document.querySelector('#cadastrar-produto').scrollIntoView({ behavior: 'smooth' });
}

// ===================================================================
// 3. CRIAÇÃO DE UM CARD
// ===================================================================

// Recebe UM produto (objeto) e devolve o <li> do card montado
function criarCard(produto) {
    // Cria o <li class="card">, a caixa do anúncio
    const card = criarElemento('li', 'card');

    const imagem = criarElemento('div', 'card-imagem');

    // Função pequena que mostra o ícone padrão (usada quando não há foto ou ela falha)
    function mostrarIconePadrao() {
        imagem.innerHTML = '<i class="fa-regular fa-image"></i>';
        imagem.setAttribute('role', 'img');
        imagem.setAttribute('aria-label', 'Imagem do produto: ' + produto.produto);
    }

    // Só tenta usar a foto se existir um link e ele for seguro (http ou https)
    const urlImagem = produto.imagem ? linkSeguro(produto.imagem) : '#';

    if (urlImagem !== '#') {
        const foto = document.createElement('img');
        foto.src = urlImagem;
        foto.alt = 'Imagem do produto: ' + produto.produto;
        foto.referrerPolicy = 'no-referrer';
        // Se o link estiver quebrado, volta para o ícone padrão
        foto.onerror = mostrarIconePadrao;
        imagem.appendChild(foto);
    } else {
        mostrarIconePadrao();
}

    // --- Bloco de informações (texto e botão) ---
    const info = criarElemento('div', 'card-info');

    // Texto da categoria, ex.: "Eletrônicos"
    const categoria = criarElemento('p', 'categoria', produto.categoria);

    // Título com o nome do produto
    const titulo = criarElemento('h3', '', produto.produto);

    // Preço já formatado como moeda
    const preco = criarElemento('p', 'preco', formatarPreco(produto.preco));

    // --- Linha da loja: ícone + nome + tipo ---
    const loja = criarElemento('p', 'loja');
    const icone = document.createElement('i');
    // Se o tipo salvo for "fisica" usa ícone de loja; senão, ícone de computador (online)
    icone.className = produto.selecao === 'fisica'
        ? 'fa-solid fa-store'
        : 'fa-solid fa-desktop';
    // Define o texto do tipo conforme a escolha do usuário
    const tipo = produto.selecao === 'fisica' ? 'Loja física' : 'Online';
    // append coloca o ícone e o texto dentro do <p class="loja">
    loja.append(icone, ' ' + produto.estabelecimento + ' • ' + tipo);

    // --- Botão "Ver oferta" (na verdade um link <a>) ---
    const botao = criarElemento('a', 'btn-oferta', 'Ver oferta');
    botao.href = linkSeguro(produto.link);   // destino: o link cadastrado (verificado)
    botao.target = '_blank';                 // abre em uma nova aba
    botao.rel = 'noopener noreferrer';       // segurança: a nova aba não controla a sua página

    // Coloca tudo dentro do bloco de informações, na ordem em que aparecem
    info.append(categoria, titulo, preco, loja, botao);

    // Editar e Excluir aparecem só para o dono do anúncio
    const usuario = usuarioAtual();
    if (usuario && produto.dono === usuario.email) {
        const acoes = criarElemento('div', 'card-acoes');

        const btnEditar = criarElemento('button', 'btn-editar', 'Editar');
        btnEditar.type = 'button';
        btnEditar.addEventListener('click', function () {
            editarProduto(produto.id);
        });

        const btnExcluir = criarElemento('button', 'btn-excluir', 'Excluir');
        btnExcluir.type = 'button';
        btnExcluir.addEventListener('click', function () {
            excluirProduto(produto.id);
        });

        acoes.append(btnEditar, btnExcluir);
        info.appendChild(acoes);
    }

    // Coloca a imagem e as informações dentro do card
    card.append(imagem, info);

    // Devolve o card pronto
    return card;
}




// ===================================================================
// 4. MOSTRAR O CATÁLOGO NA TELA
// ===================================================================

function renderizarCatalogo() {
    // Se a página não tem o catálogo (ex.: outra página do site), para por aqui
    if (!listaCatalogo) return;

    // Lê todos os produtos salvos
    const produtos = lerProdutos();

    // Limpa a lista antes de desenhar, para não duplicar cards
    listaCatalogo.innerHTML = '';

    // Se não há produtos, mostra a mensagem "Nenhum preço cadastrado"; se há, esconde
    catalogoVazio.style.display = produtos.length === 0 ? 'block' : 'none';

    // slice() faz uma cópia da lista e reverse() inverte a ordem,
    // assim os produtos mais recentes aparecem primeiro
    // forEach repete o bloco abaixo para cada produto
    produtos.slice().reverse().forEach(function (produto) {
        // Cria o card do produto e coloca dentro da <ul>
        listaCatalogo.appendChild(criarCard(produto));
    });
}

// Mostra só os anúncios do usuário logado (página "Meus preços")
function renderizarMeusPrecos() {
    const lista = document.querySelector('#meus-lista');
    if (!lista) return;   // outra página: não faz nada

    const usuario = usuarioAtual();
    if (!usuario) return;

    const vazio = document.querySelector('#meus-vazio');
    const total = document.querySelector('#total-meus');

    // filter() fica só com os produtos cujo dono é o usuário logado
    const meus = lerProdutos().filter(function (p) {
        return p.dono === usuario.email;
    });

    lista.innerHTML = '';
    total.textContent = meus.length;
    vazio.style.display = meus.length === 0 ? 'block' : 'none';

    meus.slice().reverse().forEach(function (produto) {
        lista.appendChild(criarCard(produto));
    });
}

// ===================================================================
// 5. CADASTRO DE UM NOVO PRODUTO
// ===================================================================

// Só executa se o formulário existir na página
if (cadastroProduto) {

    cadastroProduto.addEventListener('submit', function (evento) {
        evento.preventDefault();

        const usuario = usuarioAtual();
        if (!usuario) {
            alert('Entre na sua conta para cadastrar um produto.');
            window.location.href = 'login.html';
            return;
        }

        const produto = document.querySelector('#produto').value.trim();
        const categoria = document.querySelector('#categoria').value;
        const preco = document.querySelector('#preco').value;
        const estabelecimento = document.querySelector('#estabelecimento').value.trim();
        const selecao = document.querySelector('input[name="tipo-loja"]:checked').value;
        const link = document.querySelector('#link').value.trim();
        const imagem = document.querySelector('#imagem').value.trim();

        const produtos = lerProdutos();

        // O link não pode repetir, mas o próprio anúncio em edição é ignorado
        const linkExiste = produtos.some(function (p) {
            return p.link === link && p.id !== idEditando;
        });

        if (linkExiste) {
            alert('Este link já está cadastrado');
            return;
        }

        if (idEditando) {
            // MODO EDIÇÃO: acha o anúncio e confere o dono
            const posicao = produtos.findIndex(function (p) {
                return p.id === idEditando;
            });

            if (posicao === -1 || produtos[posicao].dono !== usuario.email) {
                alert('Você só pode editar os seus próprios anúncios.');
                return;
            }

            // Mantém id e dono; troca o resto
            produtos[posicao] = {
                id: produtos[posicao].id,
                produto,
                categoria,
                preco,
                estabelecimento,
                selecao,
                link,
                imagem,
                dono: produtos[posicao].dono
            };

            idEditando = null;
            document.querySelector('.btn-cadastrar').textContent = 'Cadastrar preço';
            alert('Anúncio atualizado!');

        } else {
            // MODO CADASTRO: cria um anúncio novo
            produtos.push({
                id: gerarId(),
                produto,
                categoria,
                preco,
                estabelecimento,
                selecao,
                link,
                imagem,
                dono: usuario.email
            });

            alert('Produto cadastrado com sucesso!');
        }

        localStorage.setItem('produtos', JSON.stringify(produtos));

        cadastroProduto.reset();
        renderizarCatalogo();
        renderizarComparador();
        document.querySelector('#catalogo').scrollIntoView({ behavior: 'smooth' });
    });
}


// ===================================================================
// 6. AO ABRIR A PÁGINA
// ===================================================================

//Páginas marcadas com data-protegida só abrem para quem entrou
if (document.body.dataset.protegida && !usuarioAtual()) {
    window.location.href = 'login.html';
} 

// Desenha os produtos que já estavam salvos de visitas anteriores
aplicarAcesso();
iniciarEdicaoPendente();
renderizarCatalogo();
renderizarMeusPrecos();

// ===================================================================
// 7. COMPARADOR DE PREÇOS (dinâmico)
// ===================================================================

// Ofertas de exemplo: aparecem só enquanto ninguém cadastrou produtos
const OFERTAS_EXEMPLO = [
    { id: 'ex1', produto: 'Fone de ouvido Bluetooth JBL Tune 520BT', categoria: 'Eletrônicos', preco: 189.90, estabelecimento: 'Magazine Luiza', selecao: 'online', link: '#', imagem: 'img/Headphone preto sem fio.png' },
    { id: 'ex2', produto: 'Fone de ouvido Bluetooth JBL Tune 520BT', categoria: 'Eletrônicos', preco: 209.90, estabelecimento: 'Loja Centro', selecao: 'fisica', link: '#', imagem: 'img/Headphone preto sem fio.png' },
    { id: 'ex3', produto: 'Fone de ouvido Bluetooth JBL Tune 520BT', categoria: 'Eletrônicos', preco: 229.90, estabelecimento: 'Amazon', selecao: 'online', link: '#', imagem: 'img/Headphone preto sem fio.png' },
    { id: 'ex4', produto: 'Fone de ouvido Bluetooth JBL Tune 520BT', categoria: 'Eletrônicos', preco: 234.90, estabelecimento: 'KaBum', selecao: 'online', link: '#', imagem: 'img/Headphone preto sem fio.png' }
];

// Guarda qual produto está em destaque na seção "Melhor oferta" (null = o primeiro da lista)
let produtoSelecionado = null;

// Deixa o texto minúsculo e sem acentos, para a busca ignorar maiúsculas e acentos
function normalizar(texto) {
    return String(texto || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

// CALCULAR MENOR PREÇO: devolve a oferta mais barata de uma lista
function calcularMenorPreco(ofertas) {
    return ofertas.reduce(function (menor, oferta) {
        return Number(oferta.preco) < Number(menor.preco) ? oferta : menor;
    }, ofertas[0]);
}

// Calcula menor, maior, média e quanto se economiza escolhendo a mais barata
function calcularEstatisticas(ofertas) {
    const menorOferta = calcularMenorPreco(ofertas);
    const precos = ofertas.map(function (o) { return Number(o.preco); });
    const maior = Math.max.apply(null, precos);
    const soma = precos.reduce(function (total, p) { return total + p; }, 0);
    const menor = Number(menorOferta.preco);

    return {
        menorOferta: menorOferta,
        menor: menor,
        maior: maior,
        media: soma / precos.length,
        economia: maior - menor
    };
}

// FILTRAR: busca por produto OU local (estabelecimento) + categoria, loja e tipo
function filtrarOfertas(ofertas, filtros) {
    const termo = normalizar(filtros.busca);

    return ofertas.filter(function (o) {
        const texto = normalizar(o.produto + ' ' + o.estabelecimento);

        if (termo && !texto.includes(termo)) return false;
        if (filtros.categoria && o.categoria !== filtros.categoria) return false;
        if (filtros.loja && normalizar(o.estabelecimento) !== filtros.loja) return false;
        if (filtros.tipo && o.selecao !== filtros.tipo) return false;
        return true;
    });
}

// Junta ofertas do mesmo produto (mesmo nome, ignorando maiúsculas e acentos)
function agruparPorProduto(ofertas) {
    const mapa = new Map();

    ofertas.forEach(function (o) {
        const chave = normalizar(o.produto);

        if (!mapa.has(chave)) {
            mapa.set(chave, { chave: chave, nome: o.produto, categoria: o.categoria, imagem: '', ofertas: [] });
        }

        const grupo = mapa.get(chave);
        if (!grupo.imagem && o.imagem) grupo.imagem = o.imagem;
        grupo.ofertas.push(o);
    });

    return Array.from(mapa.values());
}

// Recria as opções de um <select>, mantendo a escolha atual se ela ainda existir
function preencherSelect(select, opcoes, rotuloPadrao) {
    const atual = select.value;
    select.innerHTML = '';

    const padrao = criarElemento('option', '', rotuloPadrao);
    padrao.value = '';
    select.appendChild(padrao);

    opcoes.forEach(function (op) {
        const opcao = criarElemento('option', '', op.rotulo);
        opcao.value = op.valor;
        select.appendChild(opcao);
    });

    const existe = opcoes.some(function (op) { return op.valor === atual; });
    select.value = existe ? atual : '';
}

// Cria a imagem do produto; se não houver foto (ou falhar), mostra um ícone
function criarImagemProduto(imagem, nome, classe) {
    function placeholder() {
        const div = criarElemento('div', 'imagem-padrao' + (classe ? ' ' + classe : ''));
        div.innerHTML = '<i class="fa-regular fa-image"></i>';
        div.setAttribute('role', 'img');
        div.setAttribute('aria-label', 'Imagem do produto: ' + nome);
        return div;
    }

    // Aceita links http/https e também imagens da pasta local "img/"
    let url = '#';
    if (imagem) url = imagem.startsWith('img/') ? imagem : linkSeguro(imagem);

    if (url === '#') return placeholder();

    const foto = document.createElement('img');
    foto.src = url;
    foto.alt = 'Imagem do produto: ' + nome;
    foto.referrerPolicy = 'no-referrer';
    if (classe) foto.className = classe;
    foto.onerror = function () { foto.replaceWith(placeholder()); };
    return foto;
}

// Linha com ícone + texto (usada nos detalhes do produto)
function linhaDetalhe(classeIcone, texto) {
    const p = document.createElement('p');
    const i = document.createElement('i');
    i.className = classeIcone;
    p.append(i, ' ' + texto);
    return p;
}

// Link "Ver oferta" seguro, aberto em nova aba
function criarLinkOferta(classe, texto, url) {
    const a = criarElemento('a', classe, texto);
    a.href = linkSeguro(url);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
}

// Uma linha da lista de ofertas de um produto
function criarLinhaOferta(oferta, ehMenor) {
    const item = criarElemento('div', ehMenor ? 'product-item melhor' : 'product-item');

    if (ehMenor) item.appendChild(criarElemento('span', 'tag', 'Melhor preço'));

    const nome = criarElemento('strong', 'loja-nome', oferta.estabelecimento);
    const tipo = criarElemento('p', 'tipo-oferta', oferta.selecao === 'fisica' ? 'Loja física' : 'Online');
    const preco = criarElemento('p', '', formatarPreco(oferta.preco));
    const link = criarLinkOferta('btn-ver', 'Ver oferta', oferta.link);

    item.append(nome, tipo, preco, link);
    return item;
}

// Bloco de um produto: dados à esquerda, ofertas (da mais barata à mais cara) à direita
function criarGrupo(grupo, selecionado) {
    const stats = calcularEstatisticas(grupo.ofertas);
    const ordenadas = grupo.ofertas.slice().sort(function (a, b) {
        return Number(a.preco) - Number(b.preco);
    });

    const bloco = criarElemento('div', selecionado ? 'flexbox selecionado' : 'flexbox');

    // --- Esquerda: imagem e dados do produto ---
    const produtoInfo = criarElemento('div', 'produto-info');
    const detalhes = criarElemento('div', 'produto-detalhes');

    detalhes.appendChild(criarElemento('h3', '', grupo.nome));
    detalhes.append(
        linhaDetalhe('fa-solid fa-tag', grupo.categoria),
        linhaDetalhe('fa-solid fa-arrow-down', 'Menor preço: ' + formatarPreco(stats.menor)),
        linhaDetalhe('fa-solid fa-arrow-up', 'Maior preço: ' + formatarPreco(stats.maior)),
        linhaDetalhe('fa-solid fa-scale-balanced', 'Preço médio: ' + formatarPreco(stats.media))
    );

    if (grupo.ofertas.length > 1) {
        detalhes.appendChild(linhaDetalhe('fa-solid fa-piggy-bank', 'Economia de até ' + formatarPreco(stats.economia)));
    }

    const btnDetalhar = criarElemento('button', 'btn-detalhar', 'Ver melhor oferta');
    btnDetalhar.type = 'button';
    btnDetalhar.addEventListener('click', function () {
        produtoSelecionado = grupo.chave;
        renderizarComparador();
        document.querySelector('#melhor-oferta').scrollIntoView({ behavior: 'smooth' });
    });
    detalhes.appendChild(btnDetalhar);

    produtoInfo.append(criarImagemProduto(grupo.imagem, grupo.nome), detalhes);

    // --- Direita: lista de ofertas ---
    const lista = criarElemento('div', 'product-list');
    ordenadas.forEach(function (oferta) {
        lista.appendChild(criarLinhaOferta(oferta, Number(oferta.preco) === stats.menor));
    });

    bloco.append(produtoInfo, lista);
    return bloco;
}

// Card pequeno das "outras ofertas" (mostra quanto custa a mais que a menor)
function criarCardOutraOferta(oferta, menorPreco) {
    const li = document.createElement('li');
    const info = criarElemento('div', 'outra-info');

    const tipo = criarElemento('p', 'tipo');
    const icone = document.createElement('i');
    icone.className = oferta.selecao === 'fisica' ? 'fa-solid fa-store' : 'fa-solid fa-desktop';
    tipo.append(icone, oferta.selecao === 'fisica' ? 'Loja física' : 'Online');

    const frete = criarElemento('div', 'frete');
    const diferenca = Number(oferta.preco) - menorPreco;
    frete.append(
        criarElemento('p', '', '+ ' + formatarPreco(diferenca) + ' que o menor'),
        criarLinkOferta('btn-outra', 'Ver oferta', oferta.link)
    );

    info.append(
        criarElemento('p', 'nome-loja', oferta.estabelecimento),
        criarElemento('p', 'preco', formatarPreco(oferta.preco)),
        tipo,
        frete
    );

    li.append(criarImagemProduto(oferta.imagem, oferta.produto, 'produto'), info);
    return li;
}

// Preenche a seção "Melhor oferta encontrada" para um produto
function renderizarMelhorOferta(grupo) {
    const stats = calcularEstatisticas(grupo.ofertas);
    const melhor = stats.menorOferta;
    const total = grupo.ofertas.length;

    document.querySelector('#melhor-subtitulo').textContent =
        'Com base em ' + total + (total === 1 ? ' oferta' : ' ofertas') +
        ', encontramos o melhor preço pra você.';

    // O selo de economia só faz sentido com 2 ou mais ofertas
    document.querySelector('#selo-economia').hidden = total < 2;
    document.querySelector('#economia-valor').textContent = formatarPreco(stats.economia);

    // --- Oferta em destaque ---
    const destaque = document.querySelector('#melhor-destaque');
    destaque.innerHTML = '';

    const detalhes = criarElemento('div', 'oferta-detalhes');
    detalhes.appendChild(criarElemento('span', 'tag', 'Menor preço'));
    detalhes.appendChild(criarElemento('h3', '', grupo.nome));
    detalhes.appendChild(criarElemento('p', 'avaliacao', grupo.categoria));
    detalhes.appendChild(criarElemento('p', 'preco', formatarPreco(melhor.preco)));

    const vendedor = criarElemento('p', 'vendedor', 'na ');
    vendedor.appendChild(criarLinkOferta('', melhor.estabelecimento, melhor.link));
    detalhes.appendChild(vendedor);

    const extras = criarElemento('div', 'oferta-extras');
    extras.appendChild(linhaDetalhe(
        melhor.selecao === 'fisica' ? 'fa-solid fa-store' : 'fa-solid fa-desktop',
        melhor.selecao === 'fisica' ? 'Loja física' : 'Online'
    ));
    extras.appendChild(linhaDetalhe(
        'fa-solid fa-scale-balanced',
        total > 1 ? 'Preço médio: ' + formatarPreco(stats.media) : 'Única oferta cadastrada'
    ));
    detalhes.appendChild(extras);

    const acao = criarElemento('div', 'oferta-acao');
    const botao = criarLinkOferta('btn-destaque', 'Ver oferta ', melhor.link);
    const iconeBotao = document.createElement('i');
    iconeBotao.className = 'fa-solid fa-arrow-up-right-from-square';
    botao.appendChild(iconeBotao);
    acao.appendChild(botao);
    if (total > 1) acao.appendChild(criarElemento('p', '', 'Maior preço: ' + formatarPreco(stats.maior)));

    destaque.append(criarImagemProduto(grupo.imagem, grupo.nome), detalhes, acao);

    // --- Outras ofertas do mesmo produto ---
    const lista = document.querySelector('#outras-lista');
    lista.innerHTML = '';

    const outras = grupo.ofertas
        .filter(function (o) { return o !== melhor; })
        .sort(function (a, b) { return Number(a.preco) - Number(b.preco); });

    outras.forEach(function (oferta) {
        lista.appendChild(criarCardOutraOferta(oferta, stats.menor));
    });

    document.querySelector('#outras-titulo').hidden = outras.length === 0;
    document.querySelector('#outras-vazio').style.display = outras.length === 0 ? 'block' : 'none';
}

// Desenha tudo: filtros, lista de produtos e "Melhor oferta"
function renderizarComparador() {
    const area = document.querySelector('#resultado-lista');
    if (!area) return;   // outra página: não faz nada

    // Se ninguém cadastrou nada, usa os exemplos
    const salvos = lerProdutos();
    const usandoExemplo = salvos.length === 0;
    const base = usandoExemplo ? OFERTAS_EXEMPLO : salvos;

    document.querySelector('#aviso-exemplo').hidden = !usandoExemplo;

    // Monta as opções dos filtros a partir dos dados existentes
    const selCategoria = document.querySelector('#filtro-categoria');
    const selLoja = document.querySelector('#filtro-loja');
    const selTipo = document.querySelector('#filtro-tipo');

    const categorias = Array.from(new Set(base.map(function (o) { return o.categoria; })))
        .sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); })
        .map(function (c) { return { valor: c, rotulo: c }; });

    const lojasMapa = new Map();
    base.forEach(function (o) {
        const chave = normalizar(o.estabelecimento);
        if (!lojasMapa.has(chave)) lojasMapa.set(chave, o.estabelecimento);
    });
    const lojas = Array.from(lojasMapa, function (par) { return { valor: par[0], rotulo: par[1] }; })
        .sort(function (a, b) { return a.rotulo.localeCompare(b.rotulo, 'pt-BR'); });

    preencherSelect(selCategoria, categorias, 'Categoria');
    preencherSelect(selLoja, lojas, 'Loja');

    // Lê o que o usuário digitou/escolheu e filtra
    const busca = document.querySelector('#busca-produto').value.trim();
    const filtros = {
        busca: busca,
        categoria: selCategoria.value,
        loja: selLoja.value,
        tipo: selTipo.value
    };

    const ofertas = filtrarOfertas(base, filtros);
    const grupos = agruparPorProduto(ofertas).sort(function (a, b) {
        return (b.ofertas.length - a.ofertas.length) || a.nome.localeCompare(b.nome, 'pt-BR');
    });

    // Título e contagem
    const temFiltro = filtros.categoria || filtros.loja || filtros.tipo;
    let titulo = 'Todos os produtos.';
    if (busca) titulo = 'Resultado para "' + busca + '".';
    else if (temFiltro) titulo = 'Resultado dos filtros.';

    document.querySelector('#resultado-titulo').textContent = titulo;
    document.querySelector('#resultado-contagem').textContent =
        ofertas.length + (ofertas.length === 1 ? ' oferta encontrada' : ' ofertas encontradas');

    area.innerHTML = '';
    const melhorSecao = document.querySelector('#melhor-oferta');
    document.querySelector('#resultado-vazio').style.display = grupos.length === 0 ? 'block' : 'none';

    // Sem resultados: esconde a seção "Melhor oferta"
    if (grupos.length === 0) {
        melhorSecao.hidden = true;
        return;
    }
    melhorSecao.hidden = false;

    // Produto em destaque: o escolhido pelo usuário ou, se não houver, o primeiro
    const escolhido = grupos.find(function (g) { return g.chave === produtoSelecionado; }) || grupos[0];

    grupos.forEach(function (grupo) {
        area.appendChild(criarGrupo(grupo, grupo === escolhido));
    });

    renderizarMelhorOferta(escolhido);
}

// Liga a busca, os filtros e a busca da página inicial
function configurarComparador() {
    const form = document.querySelector('#form-busca');
    if (!form) return;

    const campo = document.querySelector('#busca-produto');

    form.addEventListener('submit', function (evento) {
        evento.preventDefault();
        renderizarComparador();
    });

    // A lista atualiza enquanto a pessoa digita
    campo.addEventListener('input', renderizarComparador);

    ['#filtro-categoria', '#filtro-loja', '#filtro-tipo'].forEach(function (seletor) {
        document.querySelector(seletor).addEventListener('change', renderizarComparador);
    });

    document.querySelector('#limpar-filtros').addEventListener('click', function () {
        campo.value = '';
        document.querySelector('#filtro-categoria').value = '';
        document.querySelector('#filtro-loja').value = '';
        document.querySelector('#filtro-tipo').value = '';
        produtoSelecionado = null;
        renderizarComparador();
    });

    // Busca da página inicial: leva o texto para o comparador
    const campoHome = document.querySelector('#busca-home');
    const botaoHome = document.querySelector('#comparar-preco-btn');

    function buscarDaHome() {
        campo.value = campoHome.value.trim();
        renderizarComparador();
        document.querySelector('#comparador').scrollIntoView({ behavior: 'smooth' });
    }

    if (campoHome && botaoHome) {
        botaoHome.addEventListener('click', buscarDaHome);
        campoHome.addEventListener('keydown', function (evento) {
            if (evento.key === 'Enter') buscarDaHome();
        });
    }

    // Se outra aba alterar os produtos, atualiza aqui também
    window.addEventListener('storage', renderizarComparador);
}

configurarComparador();
renderizarComparador();

 // ===================================
 // MOSTRAR E ESCONDER SENHA
 // ===================================

function configurarMostrarSenha(idCampo, idBotao) {
    const campo = document.getElementById(idCampo);
    const botao = document.getElementById(idBotao);

    if (!campo || !botao) {
        return;
    }

    botao.addEventListener("click", function () {

        if (campo.type === "password") {
            campo.type = "text";

            botao.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';

        } else {
            campo.type = "password";

            botao.innerHTML = '<i class="fa-regular fa-eye"></i>';
        }

    });
}


// ===================================
// CADASTRO DE USUÁRIO
// ===================================

const formularioCadastro = document.getElementById("form-cadastro");

if (formularioCadastro) {

    configurarMostrarSenha("senha-cadastro", "mostrar-senha-cadastro");

    configurarMostrarSenha("confirmar-senha-cadastro", "mostrar-confirmar-senha");

    formularioCadastro.addEventListener("submit", function (evento) {

        evento.preventDefault();

        const nome = document.getElementById("nome-cadastro").value;

        const email = document.getElementById("email-cadastro").value.toLowerCase();

        const senha = document.getElementById("senha-cadastro").value;

        const confirmarSenha = document.getElementById("confirmar-senha-cadastro").value;


        // Verificar se as senhas são iguais
        if (senha !== confirmarSenha) {
            alert("As senhas não são iguais!");
            return;
        }


        // Buscar usuários cadastrados
        let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];


        // Verificar se o e-mail já existe
        const usuarioExiste = usuarios.find(function (usuario) {
            return usuario.email === email;
        });

        if (usuarioExiste) {
            alert("Este e-mail já está cadastrado!");
            return;
        }


        // Criar novo usuário
        const novoUsuario = {
            nome: nome,
            email: email,
            senha: senha
        };


        // Adicionar usuário à lista
        usuarios.push(novoUsuario);


        // Salvar no LocalStorage
        localStorage.setItem("usuarios", JSON.stringify(usuarios));


        alert("Cadastro realizado com sucesso!");

        window.location.href = "login.html";

    });

}


// ===================================
// LOGIN DE USUÁRIO
// ===================================

const formularioLogin = document.querySelector(".formulario-login");

if (formularioLogin) {

    configurarMostrarSenha("senha", "mostrar-senha");

    formularioLogin.addEventListener("submit", function (evento) {

        evento.preventDefault();

        const email = document.getElementById("email").value.toLowerCase();

        const senha = document.getElementById("senha").value;


        // Buscar usuários cadastrados
        const usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];


        // Procurar usuário
        const usuarioEncontrado = usuarios.find(function (usuario) {
            return usuario.email === email && usuario.senha === senha;
        });


        if (usuarioEncontrado) {

            // Criar dados do usuário conectado
            const usuarioLogado = {
                nome: usuarioEncontrado.nome,
                email: usuarioEncontrado.email
            };


            // Salvar sessão
            sessionStorage.setItem("usuarioLogado", JSON.stringify(usuarioLogado));


            alert("Bem-vindo ao PreçoCerto, " + usuarioEncontrado.nome + "!");

            window.location.href = "index.html";

        } else {

            alert("E-mail ou senha incorretos!");

        }

    });

}
