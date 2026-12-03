// ===================================================================
// 1. SELEÇÃO DOS ELEMENTOS DA PÁGINA
// ===================================================================

// Pega o formulário de cadastro (o que tem a classe "form-cadastro")
const cadastroProduto = document.querySelector('.form-cadastro');

// Pega a <ul> onde os cards vão aparecer (id="catalogo-lista")
const listaCatalogo = document.querySelector('#catalogo-lista');

// Pega o parágrafo "Nenhum preço cadastrado ainda..." (id="catalogo-vazio")
const catalogoVazio = document.querySelector('#catalogo-vazio');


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


// ===================================================================
// 5. CADASTRO DE UM NOVO PRODUTO
// ===================================================================

// Só executa se o formulário existir na página
if (cadastroProduto) {

    // Quando o formulário for enviado (clique em "Cadastrar preço")...
    cadastroProduto.addEventListener('submit', function (evento) {
        // Impede o comportamento padrão (recarregar a página)
        evento.preventDefault();

        // Lê os valores digitados NO MOMENTO do envio
        // .trim() remove espaços sobrando no começo e no fim
        const produto = document.querySelector('#produto').value.trim();
        const categoria = document.querySelector('#categoria').value;
        const preco = document.querySelector('#preco').value;
        const estabelecimento = document.querySelector('#estabelecimento').value.trim();
        // ":checked" pega só o botão de rádio marcado agora (online ou física)
        const selecao = document.querySelector('input[name="tipo-loja"]:checked').value;
        const link = document.querySelector('#link').value.trim();
        const imagem = document.querySelector('#imagem').value.trim();

        // Lê os produtos já salvos
        const produtos = lerProdutos();

        // some() verifica se ALGUM produto salvo já tem o mesmo link
        const linkExiste = produtos.some(function (p) {
            return p.link === link;
        });

        // Se o link já existe, avisa e interrompe o cadastro (return sai da função)
        if (linkExiste) {
            alert('Este link já está cadastrado');
            return;
        }

        // Adiciona o novo produto no fim da lista
        // { produto, categoria, ... } é o atalho de { produto: produto, categoria: categoria, ... }
        produtos.push({ produto, categoria, preco, estabelecimento, selecao, link, imagem });

        // Salva a lista atualizada no navegador
        // JSON.stringify transforma a lista em texto, porque o localStorage só guarda texto
        localStorage.setItem('produtos', JSON.stringify(produtos));

        // Avisa o usuário
        // alert('Produto cadastrado com sucesso!');

        // Limpa os campos do formulário
        cadastroProduto.reset();

        // Redesenha o catálogo, já com o novo card
        renderizarCatalogo();

        // Rola a página suavemente até a seção do catálogo
        // document.querySelector('#catalogo').scrollIntoView({ behavior: 'smooth' });
        window.location.href = "cadastro.html";

    });
}


// ===================================================================
// 6. AO ABRIR A PÁGINA
// ===================================================================

// Desenha os produtos que já estavam salvos de visitas anteriores
renderizarCatalogo();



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