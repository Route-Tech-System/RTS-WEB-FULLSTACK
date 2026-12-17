// =====================================================
// COMUNICAÇÃO COM O BACK-END (Fetch API)
// Arquivo compartilhado por todas as páginas que usam a API.
// =====================================================

// Endereço da API Node/Express
const API_URL = "http://localhost:3000";

// Chaves usadas no localStorage para guardar a sessão
const CHAVE_TOKEN = "rts_token";
const CHAVE_USUARIO = "rts_usuario";


// =====================================
// SESSÃO (token JWT e dados do usuário)
// =====================================

function salvarSessao(token, usuario) {
    localStorage.setItem(CHAVE_TOKEN, token);
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

function obterToken() {
    return localStorage.getItem(CHAVE_TOKEN);
}

function obterUsuario() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE_USUARIO));
    } catch {
        return null;
    }
}

function encerrarSessao() {
    localStorage.removeItem(CHAVE_TOKEN);
    localStorage.removeItem(CHAVE_USUARIO);
}


// =====================================
// ERRO PERSONALIZADO DA API
// Guarda o status HTTP e os detalhes do Zod
// =====================================

class ErroApi extends Error {
    constructor(mensagem, status, detalhes = []) {
        super(mensagem);
        this.status = status;       // 0 = falha de conexão
        this.detalhes = detalhes;   // [{ campo, mensagem }] vindos do Zod
    }
}

// Mensagem padrão para cada status HTTP (caso a API não envie "erro")
function mensagemPorStatus(status) {
    const mensagens = {
        400: "Dados inválidos. Confira os campos.",
        401: "Sessão expirada. Faça login novamente.",
        403: "Você não tem permissão para esta ação.",
        404: "Registro não encontrado.",
        409: "Conflito: o registro já existe ou está ligado a outros dados.",
        500: "Erro interno do servidor. Tente novamente em instantes."
    };

    return mensagens[status] || `Erro inesperado (HTTP ${status}).`;
}


// =====================================
// FUNÇÃO GENÉRICA DE REQUISIÇÃO
// Exemplo: await requisicao("/veiculos", { metodo: "POST", corpo: dados })
// =====================================

async function requisicao(caminho, { metodo = "GET", corpo } = {}) {
    const opcoes = {
        method: metodo,
        headers: {}
    };

    // Envia o token JWT em todas as rotas protegidas
    const token = obterToken();
    if (token) {
        opcoes.headers.Authorization = `Bearer ${token}`;
    }

    // POST / PUT / PATCH: corpo em JSON
    if (corpo !== undefined) {
        opcoes.headers["Content-Type"] = "application/json";
        opcoes.body = JSON.stringify(corpo);
    }

    let resposta;

    // 1) Falha de conexão (servidor desligado, sem internet, CORS...)
    try {
        resposta = await fetch(API_URL + caminho, opcoes);
    } catch (erro) {
        throw new ErroApi(
            "Não foi possível conectar ao servidor. Verifique se a API está rodando na porta 3000.",
            0
        );
    }

    // Algumas respostas podem vir sem corpo
    const dados = await resposta.json().catch(() => null);

    // 2) Erros HTTP (400, 401, 403, 404, 409, 500...)
    if (!resposta.ok) {
        // Token vencido ou inválido: volta para o login
        if (resposta.status === 401 && token) {
            encerrarSessao();
            window.location.href = "login.html?expirada=1";
        }

        throw new ErroApi(
            dados?.erro || mensagemPorStatus(resposta.status),
            resposta.status,
            dados?.detalhes || []
        );
    }

    return dados;
}


// =====================================
// FEEDBACK VISUAL
// tipo: "carregando" | "sucesso" | "erro"
// =====================================

function mostrarMensagem(elemento, tipo, texto, detalhes = []) {
    if (!elemento) return;

    elemento.hidden = false;
    elemento.className = `mensagem mensagem-${tipo}`;
    elemento.textContent = texto;

    // Lista os erros de validação do Zod (detalhes[].mensagem)
    if (detalhes.length) {
        const lista = document.createElement("ul");

        detalhes.forEach(item => {
            const li = document.createElement("li");
            li.textContent = item.mensagem;
            lista.appendChild(li);
        });

        elemento.appendChild(lista);
    }
}

function esconderMensagem(elemento) {
    if (!elemento) return;

    elemento.hidden = true;
    elemento.textContent = "";
}

// Atalho para exibir qualquer erro vindo de requisicao()
function mostrarErro(elemento, erro) {
    const detalhes = erro instanceof ErroApi ? erro.detalhes : [];
    mostrarMensagem(elemento, "erro", erro.message, detalhes);
}


// =====================================
// PROTEÇÃO DAS PÁGINAS
// Exemplo: protegerPagina("gestor")
// =====================================

function protegerPagina(...tiposPermitidos) {
    const usuario = obterUsuario();

    if (!obterToken() || !usuario) {
        window.location.href = "login.html";
        return null;
    }

    if (tiposPermitidos.length && !tiposPermitidos.includes(usuario.tipo)) {
        window.location.href =
            usuario.tipo === "gestor" ? "painel.html" : "painelMotorista.html";
        return null;
    }

    // Mostra o nome do usuário no cabeçalho (se existir o elemento)
    const campoNome = document.getElementById("usuario-logado");
    if (campoNome) campoNome.textContent = usuario.nome;

    return usuario;
}

// =====================================
// FORMATAÇÃO (datas, dinheiro, números)
// =====================================

function formatarData(valor) {
    return new Date(valor).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

function formatarDataHora(valor) {
    const data = new Date(valor);

    return `${data.toLocaleDateString("pt-BR")} às ${data.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
    })}`;
}

function formatarPeriodo(inicio, fim) {
    return `${formatarDataHora(inicio)} - ${formatarDataHora(fim)}`;
}

function formatarMoeda(valor) {
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarKm(valor) {
    return `${Number(valor).toLocaleString("pt-BR")} km`;
}

// Cria uma célula <td> com texto (e classe opcional)
function criarCelula(texto, classe = "") {
    const celula = document.createElement("td");
    celula.textContent = texto ?? "---";
    if (classe) celula.className = classe;
    return celula;
}

// Cria um <button> com texto e ação de clique
function criarBotao(texto, aoClicar, classe = "") {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = texto;
    if (classe) botao.className = classe;
    botao.addEventListener("click", aoClicar);
    return botao;
}

// Textos e cores dos status vindos do banco
const STATUS_VEICULO = {
    disponivel: { texto: "Disponível", classe: "status-ok" },
    reservado: { texto: "Reservado", classe: "status-alerta" },
    em_manutencao: { texto: "Em manutenção", classe: "status-alerta" },
    indisponivel: { texto: "Indisponível", classe: "status-erro" }
};

const STATUS_RESERVA = {
    pendente: { texto: "Pendente", classe: "status-alerta" },
    aprovado: { texto: "Aprovada", classe: "status-ok" },
    recusado: { texto: "Recusada", classe: "status-erro" }
};


// =====================================
// RESERVAS: APROVAR / RECUSAR
// Usado no dashboard e na página de reservas
// PATCH /reservas/:id/status
// =====================================

async function decidirReserva(reserva, status) {
    const corpo = { status };

    if (status === "recusado") {
        const motivo = prompt(
            `Motivo da recusa da reserva de ${reserva.motorista?.nome || "motorista"}:`
        );

        // Cancelou a janela: não faz nada
        if (motivo === null) return null;

        corpo.motivoRecusa = motivo;
    }

    return requisicao(`/reservas/${reserva.id}/status`, {
        metodo: "PATCH",
        corpo
    });
}


// Links/botões com o atributo data-sair encerram a sessão
document.addEventListener("click", evento => {
    const botaoSair = evento.target.closest("[data-sair]");

    if (!botaoSair) return;

    evento.preventDefault();
    encerrarSessao();
    window.location.href = "index.html";
});


// =====================================
// PROTEÇÃO AUTOMÁTICA
// <body data-acesso="gestor"> ou <body data-acesso="motorista">
// O script da página usa a variável usuarioLogado.
// =====================================

const acessoDaPagina = document.body?.dataset.acesso;

const usuarioLogado = acessoDaPagina
    ? protegerPagina(...acessoDaPagina.split(","))
    : null;
