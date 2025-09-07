import jwt from 'jsonwebtoken';
import { connectDatabase } from '../config/database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'ibjb_biblioteca_secret_key_2024';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'ibjb_biblioteca_refresh_secret_2024';

// Middleware: autentica accessToken
export const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Token de acesso requerido' });

    const decoded = jwt.verify(token, JWT_SECRET);

    // Evita consulta repetida se já houver usuário no request
    if (!req.user) {
      const conn = await connectDatabase();
      const [users] = await conn.execute(
        'SELECT id, nome, email, ativo FROM usuarios_admin WHERE id = ? AND ativo = TRUE',
        [decoded.id] // ✅ usar id em vez de userId
      );

      if (users.length === 0)
        return res.status(401).json({ error: 'Usuário não encontrado ou inativo' });

      req.user = users[0];
    }

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError')
      return res.status(403).json({ error: 'Token inválido' });
    if (error.name === 'TokenExpiredError')
      return res.status(403).json({ error: 'Token expirado' });

    console.error(error);
    return res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// Gera accessToken (curto prazo)
export const generateAccessToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '15m' }); // ✅ payload consistente
};

// Gera refreshToken (longo prazo)
export const generateRefreshToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_REFRESH_SECRET, { expiresIn: '7d' }); // ✅ payload consistente
};

// Rota de refresh token
export const refreshTokenHandler = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(401).json({ error: 'Refresh token requerido' });

    const decoded = jwt.verify(token, JWT_REFRESH_SECRET);

    const conn = await connectDatabase();
    const [users] = await conn.execute(
      'SELECT id, nome, email, ativo FROM usuarios_admin WHERE id = ? AND ativo = TRUE',
      [decoded.id] // ✅ usar id
    );

    if (users.length === 0)
      return res.status(401).json({ error: 'Usuário não encontrado ou inativo' });

    const accessToken = generateAccessToken(users[0].id);

    res.json({ accessToken });
  } catch (error) {
    if (error.name === 'JsonWebTokenError')
      return res.status(403).json({ error: 'Refresh token inválido' });
    if (error.name === 'TokenExpiredError')
      return res.status(403).json({ error: 'Refresh token expirado' });

    console.error(error);
    return res.status(500).json({ error: 'Erro interno do servidor' });
  }
};

// Login simplificado para gerar access + refresh tokens
export const loginHandler = async (user) => {
  const accessToken = generateAccessToken(user.id);
  const refreshToken = generateRefreshToken(user.id);
  return { accessToken, refreshToken };
};
