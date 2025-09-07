// server/routes/adminLogs.js
import express from 'express';
import { connectDatabase } from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// ===== LISTAR LOGS =====
router.get('/', authenticateToken, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const conn = await connectDatabase();

    // Contar total de logs
    const [countResult] = await conn.execute('SELECT COUNT(*) as total FROM logs_admin');
    const total = countResult[0].total;
    const pages = Math.ceil(total / limit);

    // Buscar logs paginados
    const [logs] = await conn.execute(
      `SELECT l.id, l.acao, l.detalhes, l.data_hora, u.nome as admin_nome
       FROM logs_admin l
       LEFT JOIN usuarios_admin u ON l.admin_id = u.id
       ORDER BY l.data_hora DESC
       LIMIT ? OFFSET ?`,
      [limit, offset]
    );

    res.json({
      logs,
      pagination: { page, limit, total, pages }
    });
  } catch (error) {
    console.error('[GET /api/admin/logs] Erro ao listar logs:', error);
    res.status(500).json({ error: 'Erro ao listar logs', detalhes: error.message });
  }
});

export default router;
