import { Router } from 'express';
import { autenticar, autorizarTipo } from '../middlewares/autenticar.js';
import { validar } from '../middlewares/validar.js';
import { validarId } from '../middlewares/validarId.js';
import { motoristaSchema, atualizarMotoristaSchema } from '../schemas/motorista.schema.js';
import {
  listarMotoristas,
  buscarMotorista,
  cadastrarMotorista,
  atualizarMotorista,
  excluirMotorista
} from '../controllers/motorista.controller.js';

const router = Router();

// ======================================
// ROTAS DE MOTORISTAS
// ======================================

// Somente gestor pode gerenciar motoristas
router.get('/', autenticar, autorizarTipo('gestor'), listarMotoristas);
router.get('/:id', autenticar, autorizarTipo('gestor'), validarId, buscarMotorista);
router.post('/', autenticar, autorizarTipo('gestor'), validar(motoristaSchema), cadastrarMotorista);
router.put('/:id', autenticar, autorizarTipo('gestor'), validarId, validar(atualizarMotoristaSchema), atualizarMotorista);
router.delete('/:id', autenticar, autorizarTipo('gestor'), validarId, excluirMotorista);

export default router;