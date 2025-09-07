import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { connectDatabase } from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '12h' });
};

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email e senha são obrigatórios' });

    const conn = await connectDatabase();
    const [users] = await conn.execute(
      'SELECT id, nome, email, senha_hash, ativo FROM usuarios_admin WHERE email = ?',
      [email]
    );
    const user = users[0];
    const isValidPassword = user ? await bcrypt.compare(password, user.senha_hash) : false;
    if (!user || !user.ativo || !isValidPassword) return res.status(401).json({ error: 'Credenciais inválidas' });

    await conn.execute('UPDATE usuarios_admin SET ultimo_acesso = NOW() WHERE id = ?', [user.id]);
    const token = generateToken(user.id);

    res.json({ message: 'Login realizado com sucesso', token, user: { id: user.id, nome: user.nome, email: user.email } });
  } catch (error) {
    console.error('Erro no login:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// Verificar token
router.get('/verify', authenticateToken, async (req, res) => {
  try {
    const conn = await connectDatabase();
    const [users] = await conn.execute(
      'SELECT id, nome, email, ultimo_acesso FROM usuarios_admin WHERE id = ? AND ativo = TRUE',
      [req.user.id]
    );
    if (users.length === 0) return res.status(401).json({ error: 'Token inválido ou usuário inativo' });
    res.json({ user: users[0] });
  } catch (error) {
    console.error('Erro ao verificar token:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

export default router;
export { generateToken };
