// Cria (ou atualiza) o primeiro gestor para um banco vazio.
// Uso: npm run seed
// Opcional: SEED_GESTOR_EMAIL, SEED_GESTOR_SENHA e SEED_GESTOR_NOME no .env
import bcrypt from 'bcryptjs';
import prisma from '../src/lib/prisma.js';

const nome = process.env.SEED_GESTOR_NOME || 'Gestor Padrão';
const email = (process.env.SEED_GESTOR_EMAIL || 'gestor@rts.com').toLowerCase().trim();
const senha = process.env.SEED_GESTOR_SENHA || 'rts12345';

try {
  const senhaHash = await bcrypt.hash(senha, 12);

  await prisma.gestor.upsert({
    where: { email },
    update: {},
    create: { nome, email, senha: senhaHash },
  });

  console.log(`Gestor pronto: ${email} (troque a senha após o primeiro acesso).`);
} catch (erro) {
  console.error('Erro ao executar o seed:', erro);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
