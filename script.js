const cadastroProduto = document.querySelector('.form-cadastro')
const produtoCadastro = document.querySelector('#produto');
const categoriaCadastro = document.querySelector('#categoria');
const precoCadastro = document.querySelector('#preco');
const estabelecimentoCadastro = document.querySelector('#estabelecimento');
const selecaoCadastro = document.querySelector('input[name="tipo-loja"]:checked');
const linkCadastro = document.querySelector('#link');

cadastroProduto.addEventListener('submit',function(evento){
    evento.preventDefault();

    const produtos = JSON.parse(localStorage.getItem('produtos')) || [];
    const linkExiste = produtos.some(function(produto){
        return produto.link === linkCadastro.value;
    });
    if(linkExiste){
        alert('Este link já está cadastrado');
        return;
    }
    const novoProduto = {
        produto:produtoCadastro.value,
        categoria:categoriaCadastro.value,
        preco:precoCadastro.value,
        estabelecimento:estabelecimentoCadastro.value,
        selecao:selecaoCadastro.value,
        link:linkCadastro.value
    };
    produtos.push(novoProduto);
    localStorage.setItem('produtos', JSON.stringify(produtos));

    alert("Produto cadastrado com sucesso!")
    cadastroProduto.reset();
    window.location.href = 'produtos.html';
});