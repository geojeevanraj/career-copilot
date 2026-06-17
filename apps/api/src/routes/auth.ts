import type { FastifyInstance } from 'fastify';
import { handleRegister, handleLogin } from '../modules/auth/controller.js';

/**
 * Authentication route registrations.
 */
export async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/auth/register', handleRegister);
  fastify.post('/auth/login', handleLogin);
}
