//mostrar ou ocultar senha
function mostrarSenha() {
    const senha = document.getElementById("senha");

    if (!senha) return;

    if (senha.type === "password") {
        senha.type = "text";
    } else {
        senha.type = "password";
    }
}


//essa funcionalidade vai ser carregada quando a página estiver pronta
document.addEventListener("DOMContentLoaded", function () {


    //vai buscar os tutoriais
    const campoBusca = document.getElementById("buscar-tutorial");
    const tutoriaisBusca = document.querySelectorAll(".card-tutorial");
    const mensagemVazia = document.getElementById("nenhum-tutorial");

    if (campoBusca && mensagemVazia && tutoriaisBusca.length > 0) {

        campoBusca.addEventListener("input", function () {
            const termo = campoBusca.value.toLowerCase().trim();
            let encontrados = 0;

            tutoriaisBusca.forEach(function (tutorial) {
                const conteudo = tutorial.textContent.toLowerCase();
                const corresponde = conteudo.includes(termo);

                tutorial.hidden = !corresponde;

                if (corresponde) {
                    encontrados++;
                }
            });

            mensagemVazia.hidden = encontrados > 0;
        });
    }


    //funcoes que vão auxiliar o ajax
    function obterCSRF(formulario) {
        return formulario.querySelector(
            'input[name="csrfmiddlewaretoken"]'
        ).value;
    }

    async function enviarRequisicao(url, dados, csrf) {

        const resposta = await fetch(url, {
            method: "POST",
            headers: {
                "X-Requested-With": "XMLHttpRequest",
                "X-CSRFToken": csrf
            },
            body: dados
        });

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(resultado.erro || "Não foi possível realizar a ação.");
        }

        return resultado;
    }


    //adicionar os comentarios
    document.querySelectorAll(".form-comentario").forEach(function (formulario) {
        formulario.addEventListener("submit", async function (evento) {
            evento.preventDefault();

            const artigo = formulario.closest(".card-tutorial");
            const lista = artigo.querySelector(".lista-comentarios");
            const campoTexto = formulario.querySelector('textarea[name="texto"]');
            const botao = formulario.querySelector('button[type="submit"]');

            if (!campoTexto.value.trim()) return;

            botao.disabled = true;

            try {
                const resultado = await enviarRequisicao(
                    formulario.action,
                    new FormData(formulario),
                    obterCSRF(formulario)
                );

                const comentario = document.createElement("div");
                comentario.classList.add("comentario");
                comentario.dataset.comentarioId = resultado.id;

                const nome = document.createElement("strong");
                nome.textContent = resultado.nome;

                const texto = document.createElement("p");
                texto.classList.add("texto-comentario");
                texto.textContent = resultado.texto;

                const data = document.createElement("small");
                data.textContent = resultado.data;

                comentario.append(nome, texto, data);

                const acoes = document.createElement("div");
                acoes.classList.add("acoes-comentario");

                const editar = document.createElement("button");
                editar.type = "button";
                editar.classList.add("botao-editar-comentario");
                editar.textContent = "Editar";

                const excluir = document.createElement("button");
                excluir.type = "button";
                excluir.classList.add("botao-excluir-comentario");
                excluir.textContent = "Excluir";

                acoes.append(editar, excluir);
                comentario.appendChild(acoes);

                const mensagem = lista.querySelector(".sem-comentarios");

                if (mensagem) {
                    mensagem.remove();
                }

                lista.prepend(comentario);
                campoTexto.value = "";

            } catch (erro) {
                alert(erro.message);
            } finally {
                botao.disabled = false;
            }
        });
    });


    // editar e excluir os comentarios
    document.addEventListener("click", async function (evento) {
        const artigo = evento.target.closest(".card-tutorial");

        if (!artigo) return;

        const comentario = evento.target.closest(".comentario");

        if (!comentario) return;

        const formulario = artigo.querySelector(".form-comentario");
        const csrf = obterCSRF(formulario);
        const comentarioId = comentario.dataset.comentarioId;

        // editar
        if (evento.target.classList.contains("botao-editar-comentario")) {
            const paragrafo = comentario.querySelector(".texto-comentario");
            const novoTexto = prompt("Edite seu comentário:", paragrafo.textContent);

            if (novoTexto === null || !novoTexto.trim()) return;

            const dados = new FormData();
            dados.append("comentario_id", comentarioId);
            dados.append("texto", novoTexto.trim());

            try {
                const resultado = await enviarRequisicao(
                    artigo.dataset.urlEditar,
                    dados,
                    csrf
                );

                paragrafo.textContent = resultado.texto;

            } catch (erro) {
                alert(erro.message);
            }
        }


        //excluir
        if (evento.target.classList.contains("botao-excluir-comentario")) {
            if (!confirm("Deseja realmente excluir este comentário?")) return;

            const dados = new FormData();
            dados.append("comentario_id", comentarioId);

            try {
                await enviarRequisicao(
                    artigo.dataset.urlExcluir,
                    dados,
                    csrf
                );

                comentario.remove();

                const lista = artigo.querySelector(".lista-comentarios");

                if (!lista.querySelector(".comentario")) {
                    const mensagem = document.createElement("p");
                    mensagem.classList.add("sem-comentarios");
                    mensagem.textContent = "Ainda não há comentários neste tutorial.";
                    lista.appendChild(mensagem);
                }

            } catch (erro) {
                alert(erro.message);
            }
        }
    });


    //curtir e falar sobre o tutorial
    document.querySelectorAll(".form-curtida").forEach(function (formulario) {
        formulario.addEventListener("submit", async function (evento) {
            evento.preventDefault();

            const artigo = formulario.closest(".card-tutorial");
            const botao = formulario.querySelector(".botao-curtir");
            const quantidade = formulario.querySelector(".quantidade-curtidas");

            botao.disabled = true;

            try {
                const resultado = await enviarRequisicao(
                    formulario.action,
                    new FormData(formulario),
                    obterCSRF(formulario)
                );

                quantidade.textContent = resultado.total;

                botao.textContent = resultado.curtiu
                    ? "👍 Curtido"
                    : "👍 Curtir";

                botao.classList.toggle("curtido", resultado.curtiu);

            } catch (erro) {
                alert(erro.message);
            } finally {
                botao.disabled = false;
            }
        });
    });

});