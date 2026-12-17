// =====================================================
// REGISTRAR MANUTENÇÃO (gestor)
// GET  /veiculos      -> preencher a lista de veículos
// POST /manutencoes   -> gravar a manutenção no banco
// =====================================================

(() => {
    if (!usuarioLogado) return;

    const formulario = document.getElementById("formulario-manutencao");
    const selectVeiculo = document.getElementById("manutencao-veiculo");
    const mensagem = document.getElementById("mensagem-manutencao");
    const botaoSalvar = document.getElementById("botao-salvar-manutencao");

    let veiculos = [];

    // Data de hoje (no horário local) como padrão
    const hoje = new Date();
    hoje.setMinutes(hoje.getMinutes() - hoje.getTimezoneOffset());
    formulario.data.value = hoje.toISOString().slice(0, 10);


    // Carrega os veículos do banco no <select>
    async function carregarVeiculos() {
        try {
            veiculos = await requisicao("/veiculos");

            selectVeiculo.replaceChildren(new Option("Selecione um veículo", ""));

            veiculos.forEach(veiculo => {
                selectVeiculo.appendChild(
                    new Option(`${veiculo.modelo} (${veiculo.placa}) - ${formatarKm(veiculo.quilometragem)}`, veiculo.id)
                );
            });

            // Veio de um alerta: registrar-manutencao.html?veiculo=3
            const idDaUrl = new URLSearchParams(window.location.search).get("veiculo");
            if (idDaUrl) {
                selectVeiculo.value = idDaUrl;
                preencherKm();
            }
        } catch (erro) {
            selectVeiculo.replaceChildren(new Option("Não foi possível carregar", ""));
            mostrarErro(mensagem, erro);
        }
    }

    // Ao escolher o veículo, sugere a quilometragem atual dele
    function preencherKm() {
        const veiculo = veiculos.find(item => item.id === Number(selectVeiculo.value));
        if (veiculo) formulario.quilometragem.value = veiculo.quilometragem;
    }

    selectVeiculo.addEventListener("change", preencherKm);

    function numeroOuIndefinido(valor) {
        return valor.trim() === "" ? undefined : Number(valor);
    }


    // CREATE (POST)
    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();

        const dados = {
            veiculoId: numeroOuIndefinido(formulario.veiculoId.value),
            tipo: formulario.tipo.value,
            data: formulario.data.value || undefined,
            quilometragem: numeroOuIndefinido(formulario.quilometragem.value),
            custo: numeroOuIndefinido(formulario.custo.value),
            proximaRevisaoKm: numeroOuIndefinido(formulario.proximaRevisaoKm.value) ?? null
        };

        botaoSalvar.disabled = true;
        mostrarMensagem(mensagem, "carregando", "Salvando manutenção...");

        try {
            const resposta = await requisicao("/manutencoes", { metodo: "POST", corpo: dados });

            mostrarMensagem(mensagem, "sucesso", `${resposta.mensagem} Redirecionando...`);
            formulario.reset();

            setTimeout(() => (window.location.href = "manutencoes.html"), 1500);
        } catch (erro) {
            mostrarErro(mensagem, erro);
            botaoSalvar.disabled = false;
        }
    });


    carregarVeiculos();
})();
