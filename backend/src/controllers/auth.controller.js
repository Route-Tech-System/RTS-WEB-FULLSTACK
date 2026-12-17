import prisma from '../lib/prisma.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// LOGIN DO GESTOR
export async function loginGestor(req, res, next) {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({
        erro: 'E-mail e senha são obrigatórios.'
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET não configurado.');
    }

    const emailNormalizado = email.toLowerCase().trim();

    const gestor = await prisma.gestor.findUnique({
      where: {
        email: emailNormalizado
      }
    });

    if (!gestor || !gestor.ativo) {
      return res.status(401).json({
        erro: 'E-mail ou senha incorretos.'
      });
    }

    const senhaCorreta = await bcrypt.compare(
      senha,
      gestor.senha
    );

    if (!senhaCorreta) {
      return res.status(401).json({
        erro: 'E-mail ou senha incorretos.'
      });
    }

    const token = jwt.sign(
      {
        id: gestor.id,
        tipo: 'gestor'
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '8h'
      }
    );

    return res.status(200).json({
      mensagem: 'Login realizado com sucesso!',
      token,
      usuario: {
        id: gestor.id,
        nome: gestor.nome,
        email: gestor.email,
        tipo: 'gestor'
      }
    });

  } catch (erro) {
    next(erro);
  }
}

// LOGIN DO MOTORISTA
export async function loginMotorista(req, res, next) {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({
        erro: 'E-mail e senha são obrigatórios.'
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET não configurado.');
    }

    const emailNormalizado = email.toLowerCase().trim();

    const motorista = await prisma.motorista.findUnique({
      where: {
        email: emailNormalizado
      }
    });

    if (!motorista || !motorista.ativo) {
      return res.status(401).json({
        erro: 'E-mail ou senha incorretos.'
      });
    }

    const senhaCorreta = await bcrypt.compare(
      senha,
      motorista.senha
    );

    if (!senhaCorreta) {
      return res.status(401).json({
        erro: 'E-mail ou senha incorretos.'
      });
    }

    const token = jwt.sign(
      {
        id: motorista.id,
        tipo: 'motorista'
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '8h'
      }
    );

    return res.status(200).json({
      mensagem: 'Login realizado com sucesso!',
      token,
      usuario: {
        id: motorista.id,
        nome: motorista.nome,
        email: motorista.email,
        tipo: 'motorista'
      }
    });

  } catch (erro) {
    next(erro);
  }
}