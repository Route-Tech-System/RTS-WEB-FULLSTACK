import { Router } from 'express';
import { autenticar, autorizarTipo } from '../middlewares/autenticar.js';
import { validar } from '../middlewares/validar.js';
import { validarId } from '../middlewares/validarId.js';
import { gestorSchema, atualizarGestorSchema } from '../schemas/gestor.schema.js';
import {
  listarGestores,
  buscarGestor,
  cadastrarGestor,
  atualizarGestor,
  excluirGestor
} from '../controllers/gestor.controller.js';

const router = Router();

// ======================================
// ROTAS DE GESTORES
// ======================================

// Somente gestor autenticado
router.get('/', autenticar, autorizarTipo('gestor'), listarGestores);
router.get('/:id', autenticar, autorizarTipo('gestor'), validarId, buscarGestor);
router.post('/', autenticar, autorizarTipo('gestor'), validar(gestorSchema), cadastrarGestor);
router.put('/:id', autenticar, autorizarTipo('gestor'), validarId, validar(atualizarGestorSchema), atualizarGestor);
router.delete('/:id', autenticar, autorizarTipo('gestor'), validarId, excluirGestor);

export default router;