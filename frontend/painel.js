// =====================================================
// DASHBOARD DO GESTOR
// GET   /dashboard              -> indicadores e reservas pendentes
// GET   /notificacoes           -> pontos de atenção
// GET   /veiculos               -> situação da frota
// PATCH /reservas/:id/status    -> aprovar / recusar
// =====================================================

(() => {
    if (!usuarioLogado) return;

    const mensagem = document.getElementById("mensagem-dashboard");
    const mensagemPendentes = document.getElementById("mensagem-pendentes");

    document.getElementById("data-hoje").textContent = new Date().toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    });

    function definirTexto(id, valor) {
        document.getElementById(id).textContent = valor;
    }

    function duasCasas(numero) {
        return String(numero).padStart(2, "0");
    }


    async function carregarDashboard() {
        mostrarMensagem(mensagem, "carregando", "Carregando dados do painel...");

        try {
            const [dashboard, notificacoes, veiculos] = await Promise.all([
                requisicao("/dashboard"),
                requisicao("/notificacoes"),
                requisicao("/veiculos")
            ]);

            const resumo = dashboard.resumo;

            definirTexto("total-pendentes", duasCasas(resumo.reservasPendentes));
            definirTexto("total-disponiveis", duasCasas(resumo.veiculosDisponiveis));
            definirTexto("total-veiculos", `de ${resumo.totalVeiculos} cadastrados`);
            definirTexto("total-ativas", duasCasas(resumo.reservasAtivas));
            definirTexto("total-motoristas", duasCasas(resumo.totalMotoristas));

            definirTexto("custo-mes", formatarMoeda(resumo.custoManutencaoMes));
            definirTexto("manutencoes-mes", duasCasas(dashboard.manutencoesRecentes.length));
            definirTexto("km-media", formatarKm(resumo.quilometragemMedia));
            definirTexto("total-reservas", duasCasas(resumo.totalReservas));

            renderizarAtencao(notificacoes.notificacoes);
            renderizarPendentes(dashboard.reservasPendentes);
            renderizarFrota(veiculos);

            esconderMensagem(mensagem);
        } catch (erro) {
            mostrarErro(mensagem, erro);
        }
    }


    // Até 3 avisos mais importantes
    function renderizarAtencao(lista) {
        const container = document.getElementById("lista-atencao");

        if (!lista.length) {
            const p = document.createElement("p");
            p.className = "vazio";
            p.textContent = "Nenhum ponto de atenção no momento.";
            container.replaceChildren(p);
            return;
        }

        container.replaceChildren(...lista.slice(0, 3).map(aviso => {
            const card = document.createElement("div");
            card.className = `alerta ${aviso.prioridade === "alerta" ? "vencida" : "proxima"}`;

            const info = document.createElement("div");
            info.className = "info-veiculo";
            const titulo = document.createElement("h3");
            titulo.textContent = aviso.mensagem;
            info.appendChild(titulo);

            const situacao = document.createElement("div");
            situacao.className = "situacao";
            const rotulo = document.createElement("span");
            rotulo.textContent = aviso.titulo;
            situacao.appendChild(rotulo);

            const destino = aviso.tipo === "cnh"
                ? "motoristas.html"
                : `registrar-manutencao.html?veiculo=${aviso.veiculoId}`;

            const botao = criarBotao(
                aviso.tipo === "cnh" ? "Ver motoristas" : "Registrar manutenção",
                () => (window.location.href = destino)
            );

            card.append(info, situacao, botao);
            return card;
        }));
    }


    function renderizarPendentes(reservas) {
        const tabela = document.getElementById("tabela-pendentes");
        const aviso = document.getElementById("sem-pendentes");
        const corpo = tabela.querySelector("tbody");

        tabela.hidden = reservas.length === 0;
        aviso.hidden = reservas.length > 0;

        corpo.replaceChildren(...reservas.map(reserva => {
            const linha = document.createElement("tr");

            linha.append(
                criarCelula(reserva.motorista?.nome),
                criarCelula(`${reserva.veiculo?.modelo} (${reserva.veiculo?.placa})`),
                criarCelula(formatarPeriodo(reserva.inicio, reserva.fim)),
                criarCelula(reserva.finalidade || "---"),
                criarCelula(reserva.prioridade || "---")
            );

            const celula = document.createElement("td");
            const acoes = document.createElement("div");
            acoes.className = "botoes-acao";

            acoes.append(
                criarBotao("Aprovar", () => decidir(reserva, "aprovado", acoes), "aprovar"),
                criarBotao("Recusar", () => decidir(reserva, "recusado", acoes), "recusar")
            );

            celula.appendChild(acoes);
            linha.appendChild(celula);
            return linha;
        }));
    }

    async function decidir(reserva, status, acoes) {
        acoes.querySelectorAll("button").forEach(botao => (botao.disabled = true));

        try {
            const resposta = await decidirReserva(reserva, status);

            if (!resposta) {
                acoes.querySelectorAll("button").forEach(botao => (botao.disabled = false));
                return;
            }

            await carregarDashboard();
            mostrarMensagem(mensagemPendentes, "sucesso", resposta.mensagem);
        } catch (erro) {
            mostrarErro(mensagemPendentes, erro);
            acoes.querySelectorAll("button").forEach(botao => (botao.disabled = false));
        }
    }


    function renderizarFrota(veiculos) {
        const disponiveis = veiculos.filter(veiculo => veiculo.status === "disponivel").length;
        const barra = document.getElementById("barra-frota");

        barra.max = Math.max(veiculos.length, 1);
        barra.value = disponiveis;
        definirTexto("texto-frota", `${disponiveis} de ${veiculos.length} veículos`);

        const corpo = document.querySelector("#tabela-frota tbody");

        corpo.replaceChildren(...veiculos.map(veiculo => {
            const status = STATUS_VEICULO[veiculo.status] || { texto: veiculo.status, classe: "" };
            const linha = document.createElement("tr");

            linha.append(
                criarCelula([veiculo.marca, veiculo.modelo].filter(Boolean).join(" ")),
                criarCelula(veiculo.placa),
                criarCelula(veiculo.combustivel || "---"),
                criarCelula(formatarKm(veiculo.quilometragem)),
                criarCelula(status.texto, status.classe)
            );

            return linha;
        }));
    }


    carregarDashboard();
})();
