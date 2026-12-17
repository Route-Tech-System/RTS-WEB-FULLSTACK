// =====================================================
// AGENDAMENTO (motorista)
// GET  /veiculos?status=disponivel -> veículos para escolher
// POST /reservas                   -> solicitar reserva
// GET  /reservas                   -> minhas reservas
// =====================================================

(() => {
    if (!usuarioLogado) return;

    const formulario = document.getElementById("formulario-agendamento");
    const selectVeiculo = document.getElementById("veiculo");
    const mensagem = document.getElementById("mensagem-agendamento");
    const mensagemMinhas = document.getElementById("mensagem-minhas");
    const botaoEnviar = document.getElementById("botao-enviar");
    const corpoTabela = document.querySelector("#tabela-minhas-reservas tbody");


    async function carregarVeiculos() {
        try {
            const veiculos = await requisicao("/veiculos?status=disponivel");

            selectVeiculo.replaceChildren(
                new Option(veiculos.length ? "Selecione um veículo" : "Nenhum veículo disponível", "")
            );

            veiculos.forEach(veiculo => {
                selectVeiculo.appendChild(new Option(`${veiculo.modelo} (${veiculo.placa})`, veiculo.id));
            });

            // Veio do painel: agendamentoMotorista.html?veiculo=3
            const idDaUrl = new URLSearchParams(window.location.search).get("veiculo");
            if (idDaUrl) selectVeiculo.value = idDaUrl;
        } catch (erro) {
            selectVeiculo.replaceChildren(new Option("Não foi possível carregar", ""));
            mostrarErro(mensagem, erro);
        }
    }


    // READ - minhas reservas
    // Obs.: a API devolve todas as reservas; filtramos pelo id do motorista logado.
    async function carregarMinhasReservas() {
        mostrarMensagem(mensagemMinhas, "carregando", "Carregando suas reservas...");

        try {
            const reservas = await requisicao("/reservas");
            const minhas = reservas.filter(reserva => reserva.motoristaId === usuarioLogado.id);

            corpoTabela.replaceChildren(...minhas.map(reserva => {
                const status = STATUS_RESERVA[reserva.status] || { texto: reserva.status, classe: "" };
                const linha = document.createElement("tr");

                const celulaStatus = criarCelula(status.texto, `status ${status.classe}`);

                if (reserva.status === "recusado" && reserva.motivoRecusa) {
                    const motivo = document.createElement("small");
                    motivo.className = "motivo";
                    motivo.textContent = `Motivo: ${reserva.motivoRecusa}`;
                    celulaStatus.appendChild(motivo);
                }

                linha.append(
                    criarCelula(`${reserva.veiculo?.modelo} (${reserva.veiculo?.placa})`),
                    criarCelula(formatarPeriodo(reserva.inicio, reserva.fim)),
                    criarCelula(reserva.destino || "---"),
                    criarCelula(reserva.finalidade || "---"),
                    criarCelula(reserva.prioridade || "---"),
                    celulaStatus
                );

                return linha;
            }));

            if (minhas.length) {
                esconderMensagem(mensagemMinhas);
            } else {
                mostrarMensagem(mensagemMinhas, "sucesso", "Você ainda não tem reservas.");
            }
        } catch (erro) {
            mostrarErro(mensagemMinhas, erro);
        }
    }


    // CREATE (POST)
    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();

        // datetime-local (horário local) -> data ISO
        const paraIso = valor => (valor ? new Date(valor).toISOString() : undefined);

        const dados = {
            motoristaId: usuarioLogado.id,
            veiculoId: selectVeiculo.value ? Number(selectVeiculo.value) : undefined,
            inicio: paraIso(formulario.saida.value),
            fim: paraIso(formulario.retorno.value),
            finalidade: formulario.finalidade.value.trim() || null,
            destino: formulario.destino.value.trim() || null,
            prioridade: formulario.prioridade.value
        };

        botaoEnviar.disabled = true;
        mostrarMensagem(mensagem, "carregando", "Enviando solicitação...");

        try {
            const resposta = await requisicao("/reservas", { metodo: "POST", corpo: dados });

            formulario.reset();
            mostrarMensagem(mensagem, "sucesso", `${resposta.mensagem} Aguarde a aprovação do gestor.`);

            await carregarMinhasReservas();
        } catch (erro) {
            // 409: veículo já reservado nesse horário
            mostrarErro(mensagem, erro);
        } finally {
            botaoEnviar.disabled = false;
        }
    });


    carregarVeiculos();
    carregarMinhasReservas();
})();
