import { Router } from 'express';
import { autenticar, autorizarTipo } from '../middlewares/autenticar.js';
import { validar } from '../middlewares/validar.js';
import { validarId } from '../middlewares/validarId.js';
import { manutencaoSchema, atualizarManutencaoSchema } from '../schemas/manutencao.schema.js';
import {
  listarManutencoes,
  cadastrarManutencao,
  atualizarManutencao,
  excluirManutencao
} from '../controllers/manutencao.controller.js';

const router = Router();

// ======================================
// ROTAS DE MANUTENÇÃO
// ======================================

// Ambos podem consultar
router.get('/', autenticar, autorizarTipo('gestor', 'motorista'), listarManutencoes);

// Somente gestor pode registrar manutenção, atualizar manutenção e excluir manutenção
router.post('/', autenticar, autorizarTipo('gestor'), validar(manutencaoSchema), cadastrarManutencao);
router.put('/:id', autenticar, autorizarTipo('gestor'), validarId, validar(atualizarManutencaoSchema), atualizarManutencao);
router.delete('/:id', autenticar, autorizarTipo('gestor'), validarId, excluirManutencao);

export default router;