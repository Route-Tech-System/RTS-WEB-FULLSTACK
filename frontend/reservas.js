// =====================================================
// RESERVAS (gestor)
// GET    /reservas?status=      -> listar / filtrar
// PATCH  /reservas/:id/status   -> aprovar ou recusar
// DELETE /reservas/:id          -> excluir
// =====================================================

(() => {
    if (!usuarioLogado) return;

    const botoesFiltro = document.querySelectorAll("#filtros-reservas button[data-status]");
    const mensagem = document.getElementById("mensagem-reservas");
    const corpoTabela = document.querySelector("#tabela-reservas tbody");

    let filtroAtual = "";


    // READ - LISTAR
    async function carregarReservas() {
        mostrarMensagem(mensagem, "carregando", "Carregando reservas...");
        corpoTabela.replaceChildren();

        try {
            const caminho = filtroAtual
                ? `/reservas?status=${encodeURIComponent(filtroAtual)}`
                : "/reservas";

            const reservas = await requisicao(caminho);

            if (!reservas.length) {
                mostrarMensagem(mensagem, "sucesso", "Nenhuma reserva encontrada.");
                return;
            }

            esconderMensagem(mensagem);
            reservas.forEach(reserva => corpoTabela.appendChild(criarLinha(reserva)));
        } catch (erro) {
            mostrarErro(mensagem, erro);
        }
    }

    function criarLinha(reserva) {
        const linha = document.createElement("tr");
        const status = STATUS_RESERVA[reserva.status] || { texto: reserva.status, classe: "" };

        linha.append(
            criarCelula(reserva.motorista?.nome),
            criarCelula(`${reserva.veiculo?.modelo} (${reserva.veiculo?.placa})`),
            criarCelula(formatarPeriodo(reserva.inicio, reserva.fim)),
            criarCelula(reserva.destino || "---"),
            criarCelula(reserva.finalidade || "---"),
            criarCelula(reserva.prioridade || "---")
        );

        const celulaStatus = criarCelula(status.texto, `status ${status.classe}`);

        // Mostra o motivo quando a reserva foi recusada
        if (reserva.status === "recusado" && reserva.motivoRecusa) {
            const motivo = document.createElement("small");
            motivo.className = "motivo";
            motivo.textContent = `Motivo: ${reserva.motivoRecusa}`;
            celulaStatus.appendChild(motivo);
        }

        linha.appendChild(celulaStatus);

        const celulaAcoes = document.createElement("td");
        const acoes = document.createElement("div");
        acoes.className = "botoes-acao";

        if (reserva.status === "pendente") {
            acoes.append(
                criarBotao("Aprovar", () => alterarStatus(reserva, "aprovado", acoes), "aprovar"),
                criarBotao("Recusar", () => alterarStatus(reserva, "recusado", acoes), "recusar")
            );
        }

        acoes.appendChild(
            criarBotao("Excluir", () => excluirReserva(reserva, linha), "btn-excluir")
        );

        celulaAcoes.appendChild(acoes);
        linha.appendChild(celulaAcoes);

        return linha;
    }

    botoesFiltro.forEach(botao => {
        botao.addEventListener("click", () => {
            filtroAtual = botao.dataset.status;

            botoesFiltro.forEach(item => item.classList.remove("ativo"));
            botao.classList.add("ativo");

            carregarReservas();
        });
    });


    // UPDATE - APROVAR / RECUSAR (PATCH)
    async function alterarStatus(reserva, status, acoes) {
        acoes.querySelectorAll("button").forEach(botao => (botao.disabled = true));

        try {
            const resposta = await decidirReserva(reserva, status);

            // Gestor fechou a janela do motivo
            if (!resposta) {
                acoes.querySelectorAll("button").forEach(botao => (botao.disabled = false));
                return;
            }

            await carregarReservas();
            mostrarMensagem(mensagem, "sucesso", resposta.mensagem);
        } catch (erro) {
            mostrarErro(mensagem, erro);
            acoes.querySelectorAll("button").forEach(botao => (botao.disabled = false));
        }
    }


    // DELETE
    async function excluirReserva(reserva, linha) {
        const confirmou = confirm(
            `Excluir a reserva de ${reserva.motorista?.nome} (${reserva.veiculo?.modelo})?`
        );

        if (!confirmou) return;

        mostrarMensagem(mensagem, "carregando", "Excluindo reserva...");

        try {
            const resposta = await requisicao(`/reservas/${reserva.id}`, { metodo: "DELETE" });

            linha.remove();
            mostrarMensagem(mensagem, "sucesso", resposta.mensagem);
        } catch (erro) {
            mostrarErro(mensagem, erro);
        }
    }


    carregarReservas();
})();
