import express from 'express';

import authRoutes from './routes/auth.routes.js';
import veiculoRoutes from './routes/veiculo.routes.js';
import reservaRoutes from './routes/reserva.routes.js';
import manutencaoRoutes from './routes/manutencao.routes.js';
import motoristaRoutes from './routes/motorista.routes.js';
import gestorRoutes from './routes/gestor.routes.js';
import notificacaoRoutes from './routes/notificacao.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';

import { configurarMiddlewares } from './middlewares/config.js';
import { naoEncontrada, tratarErros } from './middlewares/tratarErros.js';

const app = express();

configurarMiddlewares(app);

// Rotas
app.use('/auth', authRoutes);
app.use('/veiculos', veiculoRoutes);
app.use('/reservas', reservaRoutes);
app.use('/manutencoes', manutencaoRoutes);
app.use('/motoristas', motoristaRoutes);
app.use('/gestores', gestorRoutes);
app.use('/notificacoes', notificacaoRoutes);
app.use('/dashboard', dashboardRoutes);

// Middlewares de tratamento de erros (sempre por último)
app.use(naoEncontrada);
app.use(tratarErros);

app.listen(3000, () => {
  console.log('Servidor rodando na porta 3000');
});