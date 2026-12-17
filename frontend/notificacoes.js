// =====================================================
// NOTIFICAÇÕES DO GESTOR
// GET /notificacoes               -> alertas de manutenção e CNH
// GET /reservas?status=pendente   -> novas solicitações
// =====================================================

(() => {
    if (!usuarioLogado) return;

    const mensagem = document.getElementById("mensagem-notificacoes");
    const lista = document.getElementById("lista-notificacoes");
    const botoesFiltro = document.querySelectorAll("#filtros-notificacoes button[data-filtro]");

    let avisos = [];
    let filtroAtual = "todos";


    async function carregarNotificacoes() {
        mostrarMensagem(mensagem, "carregando", "Carregando notificações...");

        try {
            const [resposta, pendentes] = await Promise.all([
                requisicao("/notificacoes"),
                requisicao("/reservas?status=pendente")
            ]);

            // Solicitações pendentes também viram avisos
            const solicitacoes = pendentes.map(reserva => ({
                tipo: "solicitacao",
                prioridade: "info",
                titulo: "Solicitação de reserva",
                mensagem: `${reserva.motorista?.nome} pediu o ${reserva.veiculo?.modelo} (${reserva.veiculo?.placa}) para ${formatarDataHora(reserva.inicio)}.`
            }));

            avisos = [...resposta.notificacoes, ...solicitacoes];

            document.getElementById("total-solicitacoes").textContent = solicitacoes.length;
            document.getElementById("total-alertas").textContent = resposta.totalAlertas;
            document.getElementById("total-atencao").textContent = resposta.totalAtencao;
            document.getElementById("total-avisos").textContent = avisos.length;

            esconderMensagem(mensagem);
            renderizar();
        } catch (erro) {
            mostrarErro(mensagem, erro);
        }
    }

    function destinoDoAviso(aviso) {
        if (aviso.tipo === "solicitacao") return ["Abrir reservas", "reservas.html"];
        if (aviso.tipo === "cnh") return ["Ver motoristas", "motoristas.html"];
        return ["Registrar manutenção", `registrar-manutencao.html?veiculo=${aviso.veiculoId}`];
    }

    function renderizar() {
        const visiveis = avisos.filter(aviso => filtroAtual === "todos" || aviso.tipo === filtroAtual);

        if (!visiveis.length) {
            const p = document.createElement("p");
            p.className = "vazio";
            p.textContent = "Nenhum aviso nesta categoria.";
            lista.replaceChildren(p);
            return;
        }

        lista.replaceChildren(...visiveis.map(aviso => {
            const classe = { alerta: "vencida", atencao: "proxima" }[aviso.prioridade] || "";

            const card = document.createElement("div");
            card.className = `alerta ${classe}`;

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

            const [textoBotao, destino] = destinoDoAviso(aviso);

            card.append(info, situacao, criarBotao(textoBotao, () => (window.location.href = destino)));
            return card;
        }));
    }

    botoesFiltro.forEach(botao => {
        botao.addEventListener("click", () => {
            filtroAtual = botao.dataset.filtro;

            botoesFiltro.forEach(item => item.classList.remove("ativo"));
            botao.classList.add("ativo");

            renderizar();
        });
    });


    carregarNotificacoes();
})();
