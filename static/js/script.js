// Mostrar ou ocultar senha
function mostrarSenha() {
    const senha = document.getElementById("senha");

    if (!senha) return;

    if (senha.type === "password") {
        senha.type = "text";
    } else {
        senha.type = "password";
    }
}

// Carregar funcionalidades quando a página estiver pronta
document.addEventListener("DOMContentLoaded", function () {

    const listaTutoriais = document.getElementById("lista-tutoriais");
    const campoBusca = document.getElementById("buscar-tutorial");
    const mensagemVazia = document.getElementById("nenhum-tutorial");

    // Exibir indicador de carregamento
    function mostrarCarregamento() {
        if (!listaTutoriais) return;

        listaTutoriais.innerHTML = `
            <div class="carregando">
                <div class="spinner"></div>
                <p>Carregando tutoriais...</p>
            </div>
        `;
    }

    // Filtrar tutoriais pela busca
    function filtrarTutoriais(termo) {

        const tutoriais = document.querySelectorAll(".card-tutorial");
        let encontrados = 0;

        termo = termo.toLowerCase().trim();

        tutoriais.forEach(function (tutorial) {

            const titulo = tutorial.querySelector("h2")?.textContent || "";
            const descricao = tutorial.querySelector("p")?.textContent || "";

            const conteudo = (titulo + " " + descricao).toLowerCase();

            const corresponde = conteudo.includes(termo);

            tutorial.hidden = !corresponde;

            if (corresponde) {
                encontrados++;
            }
        });

        if (mensagemVazia) {
            mensagemVazia.hidden = !termo || encontrados > 0;
        }
    }

    // Carregar tutoriais por AJAX
    function carregarTutoriais(url) {

        mostrarCarregamento();

        fetch(url, {
            method: "GET",
            headers: {
                "X-Requested-With": "XMLHttpRequest"
            }
        })
        .then(function (resposta) {

            if (!resposta.ok) {
                throw new Error("Erro ao carregar os tutoriais.");
            }

            return resposta.text();
        })
        .then(function (html) {

            listaTutoriais.innerHTML = html;

            // Aplicar novamente a pesquisa após carregar os tutoriais
            if (campoBusca && campoBusca.value.trim()) {
                filtrarTutoriais(campoBusca.value);
            } else if (mensagemVazia) {
                mensagemVazia.hidden = true;
            }

        })
        .catch(function (erro) {

            listaTutoriais.innerHTML =
                "<p>Não foi possível carregar os tutoriais. Tente novamente.</p>";

            console.error(erro);
        });
    }

    // Carregar a primeira página
    if (listaTutoriais) {
        carregarTutoriais("/tutoriais/ajax/");
    }

    // Obter token CSRF
    function obterCSRF(formulario) {

        const campoCSRF = formulario.querySelector(
            'input[name="csrfmiddlewaretoken"]'
        );

        return campoCSRF ? campoCSRF.value : "";
    }

    // Enviar requisições AJAX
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
            throw new Error(
                resultado.erro || "Não foi possível realizar a ação."
            );
        }

        return resultado;
    }

    // Evento de pesquisa
    document.addEventListener("input", function (evento) {

        if (!evento.target.matches("#buscar-tutorial")) return;

        filtrarTutoriais(evento.target.value);
    });

    // Paginação dos tutoriais por AJAX
    document.addEventListener("click", function (evento) {

        const link = evento.target.closest(".link-paginacao");

        if (!link) return;

        evento.preventDefault();

        carregarTutoriais(link.href);
    });

    // Adicionar comentários e curtir tutoriais
    document.addEventListener("submit", async function (evento) {

        const formulario = evento.target;

        // Adicionar comentário
        if (formulario.matches(".form-comentario")) {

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
        }

        // Curtir ou retirar curtida
        if (formulario.matches(".form-curtida")) {

            evento.preventDefault();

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
        }

    });

    // Editar e excluir comentários
    document.addEventListener("click", async function (evento) {

        const botaoEditar = evento.target.closest(".botao-editar-comentario");
        const botaoExcluir = evento.target.closest(".botao-excluir-comentario");

        if (!botaoEditar && !botaoExcluir) return;

        const comentario = evento.target.closest(".comentario");
        const artigo = evento.target.closest(".card-tutorial");

        if (!comentario || !artigo) return;

        const formulario = artigo.querySelector(".form-comentario");
        const csrf = obterCSRF(formulario);
        const comentarioId = comentario.dataset.comentarioId;

        // Editar comentário
        if (botaoEditar) {

            const paragrafo = comentario.querySelector(".texto-comentario");

            const novoTexto = prompt(
                "Edite seu comentário:",
                paragrafo.textContent
            );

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

        // Excluir comentário
        if (botaoExcluir) {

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

                    mensagem.textContent =
                        "Ainda não há comentários neste tutorial.";

                    lista.appendChild(mensagem);
                }

            } catch (erro) {

                alert(erro.message);
            }
        }
    });
});