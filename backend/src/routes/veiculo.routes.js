import { Router } from 'express';
import { autenticar, autorizarTipo } from '../middlewares/autenticar.js';
import { validar, validarQuery } from '../middlewares/validar.js';
import { validarId } from '../middlewares/validarId.js';
import { veiculoSchema, atualizarVeiculoSchema, filtroVeiculoSchema } from '../schemas/veiculo.schema.js';
import {
  listarVeiculos,
  buscarVeiculo,
  cadastrarVeiculo,
  atualizarVeiculo,
  excluirVeiculo
} from '../controllers/veiculo.controller.js';
import {
  buscarRevisaoVeiculo,
  buscarSituacaoVeiculo
} from '../controllers/manutencao.controller.js';

const router = Router();

// ======================================
// ROTAS DE VEÍCULOS
// ======================================

// Ambos podem consultar
router.get('/', autenticar, autorizarTipo('gestor', 'motorista'), validarQuery(filtroVeiculoSchema), listarVeiculos);
router.get('/:id', autenticar, autorizarTipo('gestor', 'motorista'), validarId, buscarVeiculo);
router.get('/:id/revisao', autenticar, autorizarTipo('gestor', 'motorista'), validarId, buscarRevisaoVeiculo);
router.get('/:id/situacao', autenticar, autorizarTipo('gestor', 'motorista'), validarId, buscarSituacaoVeiculo);

// Somente gestor pode cadastrar, editar e excluir
router.post('/', autenticar, autorizarTipo('gestor'), validar(veiculoSchema), cadastrarVeiculo);
router.put('/:id', autenticar, autorizarTipo('gestor'), validarId, validar(atualizarVeiculoSchema), atualizarVeiculo);
router.delete('/:id', autenticar, autorizarTipo('gestor'), validarId, excluirVeiculo);

export default router;