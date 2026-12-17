export function validar(schema) {
  return (req, res, next) => {
    const resultado = schema.safeParse(req.body);

    if (!resultado.success) {
      return res.status(400).json({
        erro: "Dados inválidos",
        detalhes: resultado.error.issues.map((erro) => ({
          campo: erro.path.join("."),
          mensagem: erro.message,
        })),
      });
    }

    req.body = resultado.data;
    next();
  };
}

// Valida a query string (ex.: ?status=disponivel). No Express 5 req.query é
// somente leitura, então só verificamos o resultado e não reescrevemos.
export function validarQuery(schema) {
  return (req, res, next) => {
    const resultado = schema.safeParse(req.query);

    if (!resultado.success) {
      return res.status(400).json({
        erro: "Filtro inválido",
        detalhes: resultado.error.issues.map((erro) => ({
          campo: erro.path.join("."),
          mensagem: erro.message,
        })),
      });
    }

    next();
  };
}
