// =====================================================
// PAINEL DO MOTORISTA
// GET /reservas  -> minhas reservas (filtradas pelo id do motorista)
// GET /veiculos  -> frota agora
// =====================================================

(() => {
    if (!usuarioLogado) return;

    const mensagem = document.getElementById("mensagem-painel");

    document.getElementById("nome-motorista").textContent = usuarioLogado.nome;
    document.getElementById("data-hoje").textContent = new Date().toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    });

    function duasCasas(numero) {
        return String(numero).padStart(2, "0");
    }


    async function carregarPainel() {
        mostrarMensagem(mensagem, "carregando", "Carregando seu painel...");

        try {
            const [reservas, veiculos] = await Promise.all([
                requisicao("/reservas"),
                requisicao("/veiculos")
            ]);

            const minhas = reservas.filter(reserva => reserva.motoristaId === usuarioLogado.id);
            const agora = new Date();

            const proxima = minhas
                .filter(reserva => reserva.status === "aprovado" && new Date(reserva.fim) >= agora)
                .sort((a, b) => new Date(a.inicio) - new Date(b.inicio))[0];

            if (proxima) {
                const inicio = new Date(proxima.inicio);
                document.getElementById("proxima-data").textContent =
                    inicio.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
                document.getElementById("proxima-info").textContent =
                    `${proxima.veiculo?.modelo}, às ${inicio.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
            }

            document.getElementById("total-pendentes").textContent =
                duasCasas(minhas.filter(reserva => reserva.status === "pendente").length);
            document.getElementById("total-aprovadas").textContent =
                duasCasas(minhas.filter(reserva => reserva.status === "aprovado").length);
            document.getElementById("total-disponiveis").textContent =
                duasCasas(veiculos.filter(veiculo => veiculo.status === "disponivel").length);

            renderizarFrota(veiculos);
            renderizarUltimas(minhas.slice(0, 5));

            esconderMensagem(mensagem);
        } catch (erro) {
            mostrarErro(mensagem, erro);
        }
    }

    function renderizarFrota(veiculos) {
        const corpo = document.querySelector("#tabela-frota tbody");

        corpo.replaceChildren(...veiculos.map(veiculo => {
            const status = STATUS_VEICULO[veiculo.status] || { texto: veiculo.status, classe: "" };
            const linha = document.createElement("tr");

            linha.append(
                criarCelula([veiculo.marca, veiculo.modelo].filter(Boolean).join(" ")),
                criarCelula(veiculo.placa),
                criarCelula(veiculo.combustivel || "---"),
                criarCelula(status.texto, status.classe)
            );

            const celulaAcao = document.createElement("td");

            if (veiculo.status === "disponivel") {
                celulaAcao.appendChild(criarBotao("Solicitar", () => {
                    window.location.href = `agendamentoMotorista.html?veiculo=${veiculo.id}`;
                }));
            } else {
                celulaAcao.textContent = "---";
            }

            linha.appendChild(celulaAcao);
            return linha;
        }));
    }

    function renderizarUltimas(reservas) {
        const tabela = document.getElementById("tabela-ultimas");
        document.getElementById("sem-reservas").hidden = reservas.length > 0;
        tabela.hidden = reservas.length === 0;

        tabela.querySelector("tbody").replaceChildren(...reservas.map(reserva => {
            const status = STATUS_RESERVA[reserva.status] || { texto: reserva.status, classe: "" };
            const linha = document.createElement("tr");

            linha.append(
                criarCelula(formatarDataHora(reserva.inicio)),
                criarCelula(reserva.veiculo?.modelo),
                criarCelula(reserva.destino || "---"),
                criarCelula(status.texto, status.classe)
            );

            return linha;
        }));
    }


    carregarPainel();
})();
