import { Router } from 'express';
import { autenticar, autorizarTipo } from '../middlewares/autenticar.js';
import { listarNotificacoes } from '../controllers/notificacao.controller.js';

const router = Router();

// ======================================
// ROTAS DE NOTIFICAÇÕES
// ======================================

router.get('/', autenticar, autorizarTipo('gestor', 'motorista'), listarNotificacoes);

export default router;