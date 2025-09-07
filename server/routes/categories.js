import express from 'express';
import { connectDatabase } from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const isValidHexColor = (color) => /^#[0-9A-F]{6}$/i.test(color);

// -----------------------------
// Listar todas as categorias
// -----------------------------
router.get('/', async (req, res) => {
  try {
    const conn = await connectDatabase();
    const [rows] = await conn.execute(`
      SELECT c.*, COUNT(l.id) as total_livros
      FROM categorias c
      LEFT JOIN livros l ON c.id = l.categoria_id
      GROUP BY c.id
      ORDER BY c.nome
    `);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// -----------------------------
// Criar nova categoria
// -----------------------------
router.post('/', async (req, res) => {
  try {
    const { nome, cor } = req.body;
    if (!nome || !cor) return res.status(400).json({ error: 'Nome e cor são obrigatórios' });
    if (!isValidHexColor(cor)) return res.status(400).json({ error: 'Cor inválida' });

    const conn = await connectDatabase();
    await conn.execute('INSERT INTO categorias (nome, cor) VALUES (?, ?)', [nome, cor]);

    res.json({ message: 'Categoria criada com sucesso!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao criar categoria' });
  }
});

// -----------------------------
// Atualizar categoria
// -----------------------------
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, cor } = req.body;
    if (!nome || !cor) return res.status(400).json({ error: 'Nome e cor são obrigatórios' });
    if (!isValidHexColor(cor)) return res.status(400).json({ error: 'Cor inválida' });

    const conn = await connectDatabase();
    const [result] = await conn.execute('UPDATE categorias SET nome=?, cor=? WHERE id=?', [nome, cor, id]);

    if (result.affectedRows === 0) return res.status(404).json({ error: 'Categoria não encontrada' });

    res.json({ message: 'Categoria atualizada com sucesso!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao atualizar categoria' });
  }
});

// -----------------------------
// Deletar categoria
// -----------------------------
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const conn = await connectDatabase();

    // Verificar se há livros vinculados
    const [rows] = await conn.execute('SELECT COUNT(*) as total FROM livros WHERE categoria_id=?', [id]);
    if (rows[0].total > 0) return res.status(400).json({ error: 'Não é possível excluir categoria com livros vinculados' });

    const [result] = await conn.execute('DELETE FROM categorias WHERE id=?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Categoria não encontrada' });

    res.json({ message: 'Categoria removida com sucesso!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao remover categoria' });
  }
});

export default router;
