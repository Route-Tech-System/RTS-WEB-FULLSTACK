// =====================================================
// VEÍCULOS - CRUD COMPLETO INTEGRADO COM A API
// GET    /veiculos?status=   -> listar / filtrar
// POST   /veiculos           -> cadastrar
// PUT    /veiculos/:id       -> editar
// DELETE /veiculos/:id       -> excluir
// Depende do api.js (requisicao, mostrarMensagem...)
// =====================================================

(() => {
    // Só o gestor acessa esta página (<body data-acesso="gestor">)
    if (!usuarioLogado) return;

    const formulario = document.getElementById("formulario-veiculo");
    const tituloFormulario = document.getElementById("titulo-formulario");
    const botaoSalvar = document.getElementById("botao-salvar");
    const botaoCancelar = document.getElementById("botao-cancelar");
    const mensagemFormulario = document.getElementById("mensagem-formulario");

    const botoesFiltro = document.querySelectorAll("#filtros-veiculos button[data-status]");
    const mensagemLista = document.getElementById("mensagem-lista");
    const corpoTabela = document.querySelector("#tabela-veiculos tbody");

    let filtroAtual = "";       // "" = todos
    let idEmEdicao = null;      // null = modo cadastro
    let veiculosCarregados = []; // últimos dados vindos da API


    // =====================================
    // READ - LISTAR (com filtro ?status=)
    // =====================================

    async function carregarVeiculos() {
        mostrarMensagem(mensagemLista, "carregando", "Carregando veículos...");
        corpoTabela.replaceChildren();

        try {
            const caminho = filtroAtual
                ? `/veiculos?status=${encodeURIComponent(filtroAtual)}`
                : "/veiculos";

            veiculosCarregados = await requisicao(caminho);

            renderizarTabela();
        } catch (erro) {
            mostrarErro(mensagemLista, erro);
        }
    }

    function renderizarTabela() {
        corpoTabela.replaceChildren();

        if (!veiculosCarregados.length) {
            mostrarMensagem(mensagemLista, "sucesso", "Nenhum veículo encontrado.");
            return;
        }

        esconderMensagem(mensagemLista);
        veiculosCarregados.forEach(veiculo => corpoTabela.appendChild(criarLinha(veiculo)));
    }

    function criarLinha(veiculo) {
        const linha = document.createElement("tr");
        linha.dataset.id = veiculo.id;

        const status = STATUS_VEICULO[veiculo.status] || { texto: veiculo.status, classe: "" };
        const nome = [veiculo.marca, veiculo.modelo].filter(Boolean).join(" ");

        const colunas = [
            nome,
            veiculo.placa,
            veiculo.ano,
            veiculo.combustivel || "---",
            Number(veiculo.quilometragem).toLocaleString("pt-BR")
        ];

        colunas.forEach(valor => {
            const celula = document.createElement("td");
            celula.textContent = valor;
            linha.appendChild(celula);
        });

        const celulaStatus = document.createElement("td");
        celulaStatus.textContent = status.texto;
        celulaStatus.className = `status ${status.classe}`;
        linha.appendChild(celulaStatus);

        const celulaAcoes = document.createElement("td");

        const botaoEditar = document.createElement("button");
        botaoEditar.type = "button";
        botaoEditar.textContent = "Editar";
        botaoEditar.addEventListener("click", () => iniciarEdicao(veiculo));

        const botaoExcluir = document.createElement("button");
        botaoExcluir.type = "button";
        botaoExcluir.textContent = "Excluir";
        botaoExcluir.className = "btn-excluir";
        botaoExcluir.addEventListener("click", () => excluirVeiculo(veiculo, linha, botaoExcluir));

        celulaAcoes.append(botaoEditar, botaoExcluir);
        linha.appendChild(celulaAcoes);

        return linha;
    }

    // Filtros: cada clique dispara um novo GET
    botoesFiltro.forEach(botao => {
        botao.addEventListener("click", () => {
            filtroAtual = botao.dataset.status;

            botoesFiltro.forEach(item => item.classList.remove("ativo"));
            botao.classList.add("ativo");

            carregarVeiculos();
        });
    });


    // =====================================
    // LEITURA DO FORMULÁRIO
    // =====================================

    // Campo numérico vazio vira undefined (o Zod decide se é obrigatório)
    function numeroOuIndefinido(valor) {
        return valor.trim() === "" ? undefined : Number(valor);
    }

    function lerFormulario() {
        const marca = formulario.marca.value.trim();
        const combustivel = formulario.combustivel.value;

        return {
            marca: marca || null,
            modelo: formulario.modelo.value.trim(),
            // Remove hífen e espaços: "ABC-1234" -> "ABC1234"
            placa: formulario.placa.value.replace(/[^a-zA-Z0-9]/g, ""),
            ano: numeroOuIndefinido(formulario.ano.value),
            combustivel: combustivel || null,
            quilometragem: numeroOuIndefinido(formulario.quilometragem.value),
            status: formulario.status.value
        };
    }


    // =====================================
    // CREATE (POST) e UPDATE (PUT)
    // =====================================

    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();

        const dados = lerFormulario();
        const editando = idEmEdicao !== null;

        botaoSalvar.disabled = true;
        mostrarMensagem(
            mensagemFormulario,
            "carregando",
            editando ? "Salvando alterações..." : "Cadastrando veículo..."
        );

        try {
            const resposta = editando
                ? await requisicao(`/veiculos/${idEmEdicao}`, { metodo: "PUT", corpo: dados })
                : await requisicao("/veiculos", { metodo: "POST", corpo: dados });

            sairDoModoEdicao();
            mostrarMensagem(mensagemFormulario, "sucesso", resposta.mensagem);

            // Recarrega a lista com os dados atualizados do banco
            await carregarVeiculos();
        } catch (erro) {
            // 400 do Zod mostra a lista de campos inválidos
            mostrarErro(mensagemFormulario, erro);
        } finally {
            botaoSalvar.disabled = false;
        }
    });

    function iniciarEdicao(veiculo) {
        idEmEdicao = veiculo.id;

        formulario.marca.value = veiculo.marca || "";
        formulario.modelo.value = veiculo.modelo;
        formulario.placa.value = veiculo.placa;
        formulario.ano.value = veiculo.ano;
        formulario.combustivel.value = veiculo.combustivel || "";
        formulario.quilometragem.value = veiculo.quilometragem;
        formulario.status.value = veiculo.status;

        tituloFormulario.textContent = `Editar veículo: ${veiculo.modelo} (${veiculo.placa})`;
        botaoSalvar.textContent = "Salvar alterações";
        botaoCancelar.hidden = false;
        esconderMensagem(mensagemFormulario);

        formulario.scrollIntoView({ behavior: "smooth", block: "start" });
        formulario.modelo.focus();
    }

    function sairDoModoEdicao() {
        idEmEdicao = null;
        formulario.reset();

        tituloFormulario.textContent = "Cadastrar veículo";
        botaoSalvar.textContent = "Cadastrar veículo";
        botaoCancelar.hidden = true;
    }

    botaoCancelar.addEventListener("click", () => {
        sairDoModoEdicao();
        esconderMensagem(mensagemFormulario);
    });


    // =====================================
    // DELETE
    // =====================================

    async function excluirVeiculo(veiculo, linha, botao) {
        const confirmou = confirm(
            `Deseja excluir o veículo ${veiculo.modelo} (${veiculo.placa})?`
        );

        if (!confirmou) return;

        botao.disabled = true;
        mostrarMensagem(mensagemLista, "carregando", "Excluindo veículo...");

        try {
            const resposta = await requisicao(`/veiculos/${veiculo.id}`, { metodo: "DELETE" });

            // Remove o item da tela sem recarregar a página
            linha.remove();
            veiculosCarregados = veiculosCarregados.filter(item => item.id !== veiculo.id);

            if (idEmEdicao === veiculo.id) sairDoModoEdicao();

            mostrarMensagem(mensagemLista, "sucesso", resposta.mensagem);

            if (!veiculosCarregados.length) {
                mostrarMensagem(mensagemLista, "sucesso", `${resposta.mensagem} Nenhum veículo restante.`);
            }
        } catch (erro) {
            // 409: o veículo tem reservas ou manutenções ligadas a ele
            mostrarErro(mensagemLista, erro);
            botao.disabled = false;
        }
    }


    // Carrega a lista assim que a página abre
    carregarVeiculos();
})();
