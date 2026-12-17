// =====================================================
// MANUTENÇÕES (gestor)
// GET    /manutencoes                  -> histórico
// GET    /notificacoes                 -> alertas de km
// GET    /veiculos?status=em_manutencao -> veículos parados
// DELETE /manutencoes/:id              -> excluir registro
// =====================================================

(() => {
    if (!usuarioLogado) return;

    const mensagem = document.getElementById("mensagem-manutencoes");
    const listaAlertas = document.getElementById("lista-alertas");
    const listaEmManutencao = document.getElementById("lista-em-manutencao");
    const listaHistorico = document.getElementById("lista-manutencoes");
    const campoBusca = document.getElementById("buscar-manutencao");

    let manutencoes = [];

    function texto(tag, conteudo, classe = "") {
        const elemento = document.createElement(tag);
        elemento.textContent = conteudo;
        if (classe) elemento.className = classe;
        return elemento;
    }

    function paragrafo(rotulo, valor) {
        const p = document.createElement("p");
        p.append(texto("strong", `${rotulo}: `), valor);
        return p;
    }

    function vazio(lista, frase) {
        lista.replaceChildren(texto("p", frase, "vazio"));
    }


    // Carrega tudo de uma vez
    async function carregarPagina() {
        mostrarMensagem(mensagem, "carregando", "Carregando manutenções...");

        try {
            const [listaManutencoes, notificacoes, veiculosParados] = await Promise.all([
                requisicao("/manutencoes"),
                requisicao("/notificacoes"),
                requisicao("/veiculos?status=em_manutencao")
            ]);

            manutencoes = listaManutencoes;

            const alertas = notificacoes.notificacoes.filter(item => item.tipo === "manutencao");

            document.getElementById("total-proximas").textContent =
                alertas.filter(item => item.prioridade === "atencao").length;
            document.getElementById("manu_vencida").textContent =
                alertas.filter(item => item.prioridade === "alerta").length;
            document.getElementById("manu").textContent = veiculosParados.length;
            document.getElementById("manu_realizada").textContent = manutencoes.length;

            renderizarAlertas(alertas);
            renderizarEmManutencao(veiculosParados);
            renderizarHistorico();

            esconderMensagem(mensagem);
        } catch (erro) {
            mostrarErro(mensagem, erro);
        }
    }

    function renderizarAlertas(alertas) {
        if (!alertas.length) {
            vazio(listaAlertas, "Nenhum alerta de manutenção no momento.");
            return;
        }

        listaAlertas.replaceChildren(...alertas.map(alerta => {
            const card = document.createElement("article");
            card.className = `alerta ${alerta.prioridade === "alerta" ? "vencida" : "proxima"}`;

            const info = document.createElement("div");
            info.className = "info-veiculo";
            info.append(texto("h3", alerta.titulo), texto("p", alerta.mensagem));

            const situacao = document.createElement("div");
            situacao.className = "situacao";
            situacao.append(
                texto("span", alerta.quilometrosRestantes <= 0
                    ? `Passou ${formatarKm(Math.abs(alerta.quilometrosRestantes))} do limite`
                    : `Faltam ${formatarKm(alerta.quilometrosRestantes)}`)
            );

            const botao = criarBotao("Registrar manutenção", () => {
                window.location.href = `registrar-manutencao.html?veiculo=${alerta.veiculoId}`;
            });

            card.append(info, situacao, botao);
            return card;
        }));
    }

    function renderizarEmManutencao(veiculos) {
        if (!veiculos.length) {
            vazio(listaEmManutencao, "Nenhum veículo em manutenção.");
            return;
        }

        listaEmManutencao.replaceChildren(...veiculos.map(veiculo => {
            const card = document.createElement("article");
            card.className = "veiculo";
            card.append(
                texto("h3", [veiculo.marca, veiculo.modelo].filter(Boolean).join(" ")),
                paragrafo("Placa", veiculo.placa),
                paragrafo("Quilometragem", formatarKm(veiculo.quilometragem))
            );
            return card;
        }));
    }

    // Histórico com busca local (o texto é filtrado no navegador)
    function renderizarHistorico() {
        const busca = campoBusca.value.trim().toLowerCase();

        const filtradas = manutencoes.filter(item => {
            const alvo = `${item.veiculo?.modelo} ${item.veiculo?.placa} ${item.tipo}`.toLowerCase();
            return alvo.includes(busca);
        });

        if (!filtradas.length) {
            vazio(listaHistorico, busca ? "Nenhuma manutenção encontrada." : "Nenhuma manutenção registrada.");
            return;
        }

        listaHistorico.replaceChildren(...filtradas.map(item => {
            const card = document.createElement("article");
            card.className = "card-manutencao";

            card.append(
                texto("h3", `${item.veiculo?.modelo} (${item.veiculo?.placa})`),
                paragrafo("Tipo", item.tipo === "corretiva" ? "Corretiva" : "Preventiva"),
                paragrafo("Data", formatarData(item.data)),
                paragrafo("Km", formatarKm(item.quilometragem)),
                paragrafo("Custo", formatarMoeda(item.custo))
            );

            if (item.proximaRevisaoKm) {
                card.appendChild(paragrafo("Próxima revisão", formatarKm(item.proximaRevisaoKm)));
            }

            card.appendChild(
                criarBotao("Excluir", () => excluirManutencao(item, card), "btn-excluir")
            );

            return card;
        }));
    }

    campoBusca.addEventListener("input", renderizarHistorico);


    // DELETE
    async function excluirManutencao(item, card) {
        if (!confirm(`Excluir a manutenção de ${formatarData(item.data)} do ${item.veiculo?.modelo}?`)) return;

        mostrarMensagem(mensagem, "carregando", "Excluindo manutenção...");

        try {
            const resposta = await requisicao(`/manutencoes/${item.id}`, { metodo: "DELETE" });

            card.remove();
            manutencoes = manutencoes.filter(registro => registro.id !== item.id);
            document.getElementById("manu_realizada").textContent = manutencoes.length;

            mostrarMensagem(mensagem, "sucesso", resposta.mensagem);
        } catch (erro) {
            mostrarErro(mensagem, erro);
        }
    }


    carregarPagina();
})();
