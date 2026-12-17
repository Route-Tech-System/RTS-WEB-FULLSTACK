import cors from 'cors';
import express from 'express';

// Middlewares globais: CORS e leitura de JSON no corpo das requisições
export function configurarMiddlewares(app) {
  app.use(cors());
  app.use(express.json());
}
