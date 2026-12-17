// =====================================================
// LOGIN (gestor e motorista)
// POST /auth/gestor/login  ou  POST /auth/motorista/login
// =====================================================

(() => {
    const formulario = document.getElementById("formulario-login");
    const botoesTipo = document.querySelectorAll(".tipos-cadastro button[data-tipo]");
    const mensagem = document.getElementById("mensagem-login");
    const botaoEntrar = document.getElementById("botao-entrar");

    if (!formulario) return;

    // Tipo inicial pode vir da página inicial: login.html?tipo=motorista
    const parametros = new URLSearchParams(window.location.search);
    let tipoSelecionado = parametros.get("tipo") === "motorista" ? "motorista" : "gestor";

    function selecionarTipo(tipo) {
        tipoSelecionado = tipo;

        botoesTipo.forEach(botao =>
            botao.classList.toggle("ativo", botao.dataset.tipo === tipo)
        );
    }

    botoesTipo.forEach(botao => {
        botao.addEventListener("click", () => selecionarTipo(botao.dataset.tipo));
    });

    selecionarTipo(tipoSelecionado);

    // Aviso quando o token venceu
    if (parametros.get("expirada")) {
        mostrarMensagem(mensagem, "erro", "Sua sessão expirou. Faça login novamente.");
    }

    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();

        const email = document.getElementById("login-email").value.trim();
        const senha = document.getElementById("login-senha").value;

        if (!email || !senha) {
            mostrarMensagem(mensagem, "erro", "Informe e-mail e senha.");
            return;
        }

        // Remove uma sessão antiga antes de entrar de novo
        encerrarSessao();

        botaoEntrar.disabled = true;
        mostrarMensagem(mensagem, "carregando", "Entrando...");

        try {
            const resposta = await requisicao(`/auth/${tipoSelecionado}/login`, {
                metodo: "POST",
                corpo: { email, senha }
            });

            salvarSessao(resposta.token, resposta.usuario);

            mostrarMensagem(mensagem, "sucesso", resposta.mensagem || "Login realizado!");

            window.location.href =
                resposta.usuario.tipo === "gestor" ? "painel.html" : "painelMotorista.html";

        } catch (erro) {
            mostrarErro(mensagem, erro);
            botaoEntrar.disabled = false;
        }
    });
})();
