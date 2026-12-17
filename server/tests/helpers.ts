import jwt from 'jsonwebtoken';
import type { User } from '../src/models/users.model.js';

// Faux secret, uniquement pour les tests (jamais un vrai secret, règle 5 des tests)
export const TEST_JWT_SECRET = 'secret-de-test-uniquement';

// Faux utilisateurs (pas de vraies données)
export const fakeUsers: Record<number, User> = {
  1: { id: 1, last_name: 'Admin', first_name: 'Alice', email: 'admin@test.fr', role: 'admin', class_id: null },
  2: { id: 2, last_name: 'Prof', first_name: 'Paul', email: 'prof@test.fr', role: 'teacher', class_id: 10 },
  3: { id: 3, last_name: 'Eleve', first_name: 'Emma', email: 'eleve@test.fr', role: 'student', class_id: 10 },
  4: { id: 4, last_name: 'Eleve', first_name: 'Hugo', email: 'hugo@test.fr', role: 'student', class_id: 10 },
  5: { id: 5, last_name: 'Admin', first_name: 'Bob', email: 'admin2@test.fr', role: 'admin', class_id: null },
};

export const ADMIN = 1;
export const TEACHER = 2;
export const STUDENT = 3;

export function tokenFor(userId: number, options: jwt.SignOptions = {}, secret = TEST_JWT_SECRET) {
  return jwt.sign({}, secret, { subject: String(userId), algorithm: 'HS256', expiresIn: '1h', ...options });
}

export function bearer(userId: number) {
  return `Bearer ${tokenFor(userId)}`;
}
