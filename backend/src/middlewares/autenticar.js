
import jwt from 'jsonwebtoken';

// VERIFICAR SE O USUÁRIO ESTÁ AUTENTICADO
export function autenticar(req, res, next) {
  try {
    const cabecalho = req.headers.authorization;

    if (!cabecalho) {
      return res.status(401).json({
        erro: 'Token não informado.',
      });
    }

    // O formato esperado é: Bearer TOKEN
    const [tipo, token] = cabecalho.split(' ');

    if (tipo !== 'Bearer' || !token) {
      return res.status(401).json({
        erro: 'Formato de token inválido.',
      });
    }

    // Verifica se o token é válido
    const dadosUsuario = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Disponibiliza os dados do usuário para as rotas
    req.usuario = dadosUsuario;

    next();
  } catch (erro) {
    return res.status(401).json({
      erro: 'Token inválido ou expirado.',
    });
  }
}

// VERIFICAR O TIPO DE USUÁRIO
export function autorizarTipo(...tiposPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        erro: 'Usuário não autenticado.',
      });
    }

    if (!tiposPermitidos.includes(req.usuario.tipo)) {
      return res.status(403).json({
        erro: 'Você não tem permissão para acessar este recurso.',
      });
    }

    next();
  };
}
