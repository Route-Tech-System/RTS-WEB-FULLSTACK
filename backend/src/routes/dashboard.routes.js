import { Router } from 'express';
import { autenticar, autorizarTipo } from '../middlewares/autenticar.js';
import { buscarDashboard } from '../controllers/dashboard.controller.js';

const router = Router();

// ======================================
// ROTA DO DASHBOARD
// ======================================

router.get('/', autenticar, autorizarTipo('gestor'), buscarDashboard);

export default router;