import express from "express";
import cors from "cors";
import fileUpload from "express-fileupload";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import fs from "fs";

import authRoutes from "./routes/auth.js";
import booksRoutes from "./routes/books.js";
import categoriesRoutes from "./routes/categories.js";
import adminRoutes from "./routes/admin.js";
import statsRoutes from "./routes/stats.js";
import adminLogsRoutes from "./routes/adminLogs.js"; // NOVO
import { initDatabase, connectDatabase } from "./config/database.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// ===== Uploads =====
const uploadsDir =
  process.env.NODE_ENV === "production"
    ? "/tmp/uploads"
    : path.join(__dirname, "../public/uploads");

console.log("NODE_ENV:", process.env.NODE_ENV);
console.log("uploadsDir:", uploadsDir);

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ===== Middlewares =====
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  fileUpload({
    createParentPath: true,
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
    abortOnLimit: true,
    useTempFiles: true,
    tempFileDir: "/tmp/",
  })
);

app.use("/uploads", express.static(uploadsDir));

// ===== Inicializar banco =====
initDatabase()
  .then(() => console.log("Banco inicializado com sucesso!"))
  .catch((err) => console.error("Erro ao inicializar banco:", err));

// ===== Rotas =====
app.use("/api/auth", authRoutes);
app.use("/api/books", booksRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/logs", adminLogsRoutes); // NOVO
app.use("/api/stats", statsRoutes);

// ===== Health check =====
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "API da Biblioteca IBJB está funcionando!" });
});

// ===== Servir frontend (Vite) =====
if (process.env.NODE_ENV === "production") {
  const frontendPath = path.join(__dirname, "../client/dist");
  console.log("frontendPath:", frontendPath);

  app.use(express.static(frontendPath));

  app.get("*", (req, res) => {
    res.sendFile(path.resolve(frontendPath, "index.html"));
  });
}

// ===== Middleware global de captura de erros =====
app.use((err, req, res, next) => {
  console.error("Erro não tratado:", err);
  res.status(500).json({ error: "Erro interno do servidor", detalhes: err.message });
});

// ===== Start server =====
app.listen(PORT, () => {
  console.log(`🚀 Servidor da Biblioteca IBJB rodando na porta ${PORT}`);
});
