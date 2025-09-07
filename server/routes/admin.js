import express from 'express';
import { connectDatabase } from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

// ===== LISTAR USUÁRIOS =====
router.get('/', authenticateToken, async (req, res) => {
  try {
    const conn = await connectDatabase();
    const [users] = await conn.execute(`
      SELECT id, nome, email, ativo, criado_em, ultimo_acesso
      FROM usuarios_admin
      ORDER BY criado_em DESC
    `);
    res.json(users);
  } catch (error) {
    console.error('[GET /api/admin] Erro ao listar usuários:', error);
    res.status(500).json({ error: 'Erro ao listar usuários', detalhes: error.message });
  }
});

// ===== CRIAR USUÁRIO =====
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { nome, email, password, ativo } = req.body;

    console.log('[POST /api/admin] Dados recebidos:', { nome, email, password: password ? '*****' : '', ativo });

    if (!nome?.trim() || !email?.trim() || !password?.trim()) {
      return res.status(400).json({ error: 'Nome, email e senha são obrigatórios' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Senha deve ter pelo menos 6 caracteres' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Email inválido' });
    }

    const hash = await bcrypt.hash(password, 10);
    const conn = await connectDatabase();
    const ativoInt = ativo ? 1 : 0;

    // Inserção no banco usando a coluna correta "senha_hash"
    await conn.execute(
      'INSERT INTO usuarios_admin (nome, email, senha_hash, ativo, criado_em) VALUES (?, ?, ?, ?, NOW())',
      [nome, email, hash, ativoInt]
    );

    res.json({ message: 'Usuário criado com sucesso!' });
  } catch (error) {
    console.error('[POST /api/admin] Erro ao criar usuário:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Email já cadastrado' });
    }

    res.status(500).json({ error: 'Erro ao criar usuário', detalhes: error.sqlMessage || error.message });
  }
});

// ===== ATUALIZAR USUÁRIO =====
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, email, password, ativo } = req.body;

    console.log(`[PUT /api/admin/${id}] Dados recebidos:`, { nome, email, password: password ? '*****' : '', ativo });

    if (!nome?.trim() || !email?.trim()) {
      return res.status(400).json({ error: 'Nome e email são obrigatórios' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Email inválido' });
    }

    const conn = await connectDatabase();
    const ativoInt = ativo ? 1 : 0;

    if (password?.trim()) {
      if (password.length < 6) {
        return res.status(400).json({ error: 'Senha deve ter pelo menos 6 caracteres' });
      }
      const hash = await bcrypt.hash(password, 10);
      await conn.execute(
        'UPDATE usuarios_admin SET nome=?, email=?, senha_hash=?, ativo=? WHERE id=?',
        [nome, email, hash, ativoInt, id]
      );
    } else {
      await conn.execute(
        'UPDATE usuarios_admin SET nome=?, email=?, ativo=? WHERE id=?',
        [nome, email, ativoInt, id]
      );
    }

    res.json({ message: 'Usuário atualizado com sucesso!' });
  } catch (error) {
    console.error(`[PUT /api/admin/${req.params.id}] Erro ao atualizar usuário:`, error);
    res.status(500).json({ error: 'Erro ao atualizar usuário', detalhes: error.sqlMessage || error.message });
  }
});

// ===== DELETAR USUÁRIO =====
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`[DELETE /api/admin/${id}] Tentando remover usuário`);
    
    const conn = await connectDatabase();
    const [result] = await conn.execute('DELETE FROM usuarios_admin WHERE id=?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    res.json({ message: 'Usuário removido com sucesso!' });
  } catch (error) {
    console.error(`[DELETE /api/admin/${req.params.id}] Erro ao remover usuário:`, error);
    res.status(500).json({ error: 'Erro ao remover usuário', detalhes: error.sqlMessage || error.message });
  }
});

export default router;
