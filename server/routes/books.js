import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import XLSX from "xlsx";
import sanitize from "sanitize-filename";

import { connectDatabase } from "../config/database.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ========================
// Exportar para Excel (admin)
// ========================
router.get("/export/excel", authenticateToken, async (req, res) => {
  try {
    const conn = await connectDatabase();
    const [rows] = await conn.execute(`
      SELECT l.titulo, l.autor, c.nome as categoria, l.quantidade, l.disponivel,
             l.isbn, l.editora, l.ano_publicacao, l.descricao, l.localizacao
      FROM livros l
      JOIN categorias c ON l.categoria_id = c.id
      ORDER BY l.titulo
    `);

    if (rows.length === 0) {
      return res.status(404).json({ error: "Nenhum livro para exportar" });
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "Acervo IBJB");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    res.setHeader("Content-Disposition", "attachment; filename=acervo_ibjb.xlsx");
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.send(buffer);
  } catch (error) {
    console.error("Erro ao exportar Excel:", error);
    res.status(500).json({ error: "Erro ao gerar arquivo Excel" });
  }
});

// ========================
// Buscar livros (público)
// ========================
router.get("/", async (req, res) => {
  try {
    let { search, categoria, autor, page = 1, limit = 12 } = req.query;

    page = parseInt(page) || 1;
    limit = Math.min(parseInt(limit) || 12, 100);
    const offset = (page - 1) * limit;

    const conn = await connectDatabase();

    let query = `
      SELECT l.*, c.nome as categoria_nome, c.cor as categoria_cor
      FROM livros l
      JOIN categorias c ON l.categoria_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      const term = `%${search}%`;
      query += " AND (l.titulo LIKE ? OR l.autor LIKE ? OR l.descricao LIKE ?)";
      params.push(term, term, term);
    }
    if (categoria) {
      query += " AND c.nome = ?";
      params.push(categoria);
    }
    if (autor) {
      query += " AND l.autor LIKE ?";
      params.push(`%${autor}%`);
    }

    // Contagem total antes de LIMIT/OFFSET
    const countQuery = query.replace(/ORDER BY.*/i, '');
    const [countResult] = await conn.execute(
      `SELECT COUNT(*) as total FROM (${countQuery}) as counted`,
      params
    );
    const total = countResult[0].total;

    // Query final com LIMIT e OFFSET como valores literais
    query += ` ORDER BY l.titulo ASC LIMIT ${limit} OFFSET ${offset}`;

    const [rows] = await conn.execute(query, params);

    res.json({
      livros: rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Erro ao buscar livros:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

// ========================
// Buscar livro por ID (público)
// ========================
router.get("/view/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const idNum = parseInt(id);
    if (isNaN(idNum)) return res.status(400).json({ error: "ID inválido" });

    const conn = await connectDatabase();
    const [rows] = await conn.execute(
      `
      SELECT l.*, c.nome as categoria_nome, c.cor as categoria_cor
      FROM livros l
      JOIN categorias c ON l.categoria_id = c.id
      WHERE l.id = ?
      `,
      [idNum]
    );

    if (!rows[0]) return res.status(404).json({ error: "Livro não encontrado" });

    res.json(rows[0]);
  } catch (error) {
    console.error("Erro ao buscar livro:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

// ========================
// Criar livro (admin)
// ========================
router.post("/", authenticateToken, async (req, res) => {
  try {
    const {
      titulo,
      autor,
      categoria_id,
      quantidade = 1,
      isbn,
      editora,
      ano_publicacao,
      descricao,
      localizacao,
    } = req.body;

    if (!titulo || !autor || !categoria_id) {
      return res.status(400).json({ error: "Título, autor e categoria são obrigatórios" });
    }

    let imageName = null;
    if (req.files?.imagem_capa) {
      const image = req.files.imagem_capa;
      const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
      if (!allowedTypes.includes(image.mimetype)) {
        return res.status(400).json({ error: "Tipo de arquivo inválido" });
      }

      imageName = `${Date.now()}_${sanitize(image.name)}`;
      const uploadPath = path.join(__dirname, "../../public/uploads", imageName);
      await image.mv(uploadPath);
    }

    const conn = await connectDatabase();
    const [result] = await conn.execute(
      `
      INSERT INTO livros
      (titulo, autor, categoria_id, quantidade, disponivel, isbn, editora, ano_publicacao, imagem_capa, descricao, localizacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [titulo, autor, categoria_id, quantidade, quantidade, isbn, editora, ano_publicacao, imageName, descricao, localizacao]
    );

    await conn.execute(
      "INSERT INTO logs (admin_id, acao, detalhes) VALUES (?, ?, ?)",
      [req.user.id, "Cadastrou livro", `Livro "${titulo}" por ${autor}`]
    );

    res.status(201).json({ message: "Livro cadastrado com sucesso", id: result.insertId });
  } catch (error) {
    console.error("Erro ao criar livro:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
});

export default router;
