// =====================================================
// MOTORISTAS (gestor)
// GET    /motoristas       -> listar
// POST   /motoristas       -> cadastrar
// PUT    /motoristas/:id   -> ativar / desativar
// DELETE /motoristas/:id   -> excluir
// =====================================================

(() => {
    if (!usuarioLogado) return;

    const formulario = document.getElementById("formulario-motorista");
    const painelCadastro = document.getElementById("painel-cadastro");
    const mensagemFormulario = document.getElementById("mensagem-formulario");
    const botaoCadastrar = document.getElementById("botao-cadastrar");

    const botoesFiltro = document.querySelectorAll("#filtros-motoristas button[data-filtro]");
    const campoBusca = document.getElementById("buscar-motorista");
    const mensagemLista = document.getElementById("mensagem-lista");
    const corpoTabela = document.querySelector("#tabela-motoristas tbody");

    const SITUACAO_CNH = {
        em_dia: "status-ok",
        proxima: "status-alerta",
        vencida: "status-erro"
    };

    let motoristas = [];
    let filtroAtual = "todos";


    // READ - LISTAR
    async function carregarMotoristas() {
        mostrarMensagem(mensagemLista, "carregando", "Carregando motoristas...");

        try {
            motoristas = await requisicao("/motoristas");
            renderizarTabela();
        } catch (erro) {
            corpoTabela.replaceChildren();
            mostrarErro(mensagemLista, erro);
        }
    }

    // Filtro (ativo/inativo) e busca são aplicados no navegador
    function renderizarTabela() {
        const busca = campoBusca.value.trim().toLowerCase();

        const visiveis = motoristas.filter(motorista => {
            const combinaFiltro =
                filtroAtual === "todos" ||
                (filtroAtual === "ativo" ? motorista.ativo : !motorista.ativo);

            const combinaBusca =
                motorista.nome.toLowerCase().includes(busca) ||
                (motorista.matricula || "").toLowerCase().includes(busca);

            return combinaFiltro && combinaBusca;
        });

        corpoTabela.replaceChildren(...visiveis.map(criarLinha));

        if (!visiveis.length) {
            mostrarMensagem(mensagemLista, "sucesso", "Nenhum motorista encontrado.");
        } else {
            esconderMensagem(mensagemLista);
        }
    }

    function criarLinha(motorista) {
        const linha = document.createElement("tr");

        linha.append(
            criarCelula(motorista.nome),
            criarCelula(motorista.matricula || "---"),
            criarCelula(motorista.email),
            criarCelula(motorista.telefone || "---"),
            criarCelula(motorista.categoriaCnh),
            criarCelula(formatarData(motorista.validadeCnh), SITUACAO_CNH[motorista.statusCnh] || ""),
            criarCelula(motorista.ativo ? "Ativo" : "Inativo", `status ${motorista.ativo ? "status-ok" : "status-erro"}`)
        );

        const celulaAcoes = document.createElement("td");
        const acoes = document.createElement("div");
        acoes.className = "botoes-acao";

        acoes.append(
            motorista.ativo
                ? criarBotao("Desativar", () => alterarSituacao(motorista, false, acoes), "recusar")
                : criarBotao("Ativar", () => alterarSituacao(motorista, true, acoes), "aprovar"),
            criarBotao("Excluir", () => excluirMotorista(motorista), "btn-excluir")
        );

        celulaAcoes.appendChild(acoes);
        linha.appendChild(celulaAcoes);

        return linha;
    }

    botoesFiltro.forEach(botao => {
        botao.addEventListener("click", () => {
            filtroAtual = botao.dataset.filtro;

            botoesFiltro.forEach(item => item.classList.remove("ativo"));
            botao.classList.add("ativo");

            renderizarTabela();
        });
    });

    campoBusca.addEventListener("input", renderizarTabela);


    // CREATE (POST)
    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();

        const opcional = valor => valor.trim() || null;

        const dados = {
            nome: formulario.nome.value.trim(),
            matricula: opcional(formulario.matricula.value),
            email: formulario.email.value.trim(),
            telefone: opcional(formulario.telefone.value),
            cnh: formulario.cnh.value.replace(/\D/g, ""),
            categoriaCnh: formulario.categoriaCnh.value,
            validadeCnh: formulario.validadeCnh.value || undefined,
            senha: formulario.senha.value
        };

        botaoCadastrar.disabled = true;
        mostrarMensagem(mensagemFormulario, "carregando", "Cadastrando motorista...");

        try {
            const resposta = await requisicao("/motoristas", { metodo: "POST", corpo: dados });

            formulario.reset();
            mostrarMensagem(mensagemFormulario, "sucesso", resposta.mensagem || "Motorista cadastrado!");

            await carregarMotoristas();
        } catch (erro) {
            mostrarErro(mensagemFormulario, erro);
        } finally {
            botaoCadastrar.disabled = false;
        }
    });


    // UPDATE (PUT) - ativar / desativar
    async function alterarSituacao(motorista, ativo, acoes) {
        acoes.querySelectorAll("button").forEach(botao => (botao.disabled = true));

        try {
            const resposta = await requisicao(`/motoristas/${motorista.id}`, {
                metodo: "PUT",
                corpo: { ativo }
            });

            motorista.ativo = ativo;
            renderizarTabela();
            mostrarMensagem(mensagemLista, "sucesso", resposta.mensagem || "Motorista atualizado!");
        } catch (erro) {
            mostrarErro(mensagemLista, erro);
            acoes.querySelectorAll("button").forEach(botao => (botao.disabled = false));
        }
    }


    // DELETE
    async function excluirMotorista(motorista) {
        if (!confirm(`Excluir o motorista ${motorista.nome}?`)) return;

        mostrarMensagem(mensagemLista, "carregando", "Excluindo motorista...");

        try {
            const resposta = await requisicao(`/motoristas/${motorista.id}`, { metodo: "DELETE" });

            motoristas = motoristas.filter(item => item.id !== motorista.id);
            renderizarTabela();
            mostrarMensagem(mensagemLista, "sucesso", resposta.mensagem || "Motorista excluído!");
        } catch (erro) {
            // 409: o motorista tem reservas no histórico
            mostrarErro(mensagemLista, erro);
        }
    }


    // Abre o formulário quando ainda não há motoristas
    carregarMotoristas().then(() => {
        if (!motoristas.length) painelCadastro.open = true;
    });
})();
