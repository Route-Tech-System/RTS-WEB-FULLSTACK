import { Router } from 'express';

import { validar } from '../middlewares/validar.js';
import { loginSchema } from '../schemas/auth.schema.js';
import {
  loginGestor,
  loginMotorista
} from '../controllers/auth.controller.js';

const router = Router();

router.post('/gestor/login', validar(loginSchema), loginGestor);
router.post('/motorista/login', validar(loginSchema), loginMotorista);

export default router;
