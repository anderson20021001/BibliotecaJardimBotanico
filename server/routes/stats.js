import express from 'express';
import { connectDatabase } from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// ========================
// Estatísticas do dashboard
// ========================
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const conn = await connectDatabase();

    // Contagem total de livros, categorias, admins e exemplares
    const [[{ total: livros }]] = await conn.execute('SELECT COUNT(*) as total FROM livros');
    const [[{ total: categorias }]] = await conn.execute('SELECT COUNT(*) as total FROM categorias');
    const [[{ total: admins }]] = await conn.execute(
      'SELECT COUNT(*) as total FROM usuarios_admin WHERE ativo = TRUE'
    );
    const [[{ total: exemplares }]] = await conn.execute(
      'SELECT COALESCE(SUM(quantidade),0) as total FROM livros'
    );

    // Livros por categoria
    const [livrosPorCategoria] = await conn.execute(`
      SELECT c.nome as categoria, c.cor, COUNT(l.id) as total
      FROM categorias c
      LEFT JOIN livros l ON c.id = l.categoria_id
      GROUP BY c.id
      ORDER BY total DESC
    `);

    // Últimos livros cadastrados (5 últimos)
    const [ultimosLivros] = await conn.execute(`
      SELECT l.titulo, l.autor, c.nome as categoria, l.criado_em
      FROM livros l
      JOIN categorias c ON l.categoria_id = c.id
      ORDER BY l.criado_em DESC
      LIMIT 5
    `);

    // Últimas atividades recentes (logs) - 5 últimos
    const [atividadesRecentes] = await conn.execute(`
      SELECT lg.acao, lg.detalhes, lg.data_hora, u.nome as admin_nome
      FROM logs lg
      JOIN usuarios_admin u ON lg.admin_id = u.id
      ORDER BY lg.data_hora DESC
      LIMIT 5
    `);

    res.json({
      totais: { livros, categorias, admins, exemplares },
      livrosPorCategoria,
      ultimosLivros,
      atividadesRecentes
    });
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);

    // Mensagem detalhada em DEV
    const message =
      process.env.NODE_ENV === 'development'
        ? error.message || error
        : 'Erro interno do servidor';

    res.status(500).json({ error: message });
  }
});

export default router;
