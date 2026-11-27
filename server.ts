import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Support JSON request bodies
  app.use(express.json({ limit: '10mb' }));

  // In-memory global patient queue store
  let globalPatients: any[] | null = null;

  // Get current patient queue
  app.get("/api/patients", (req, res) => {
    res.json({ patients: globalPatients });
  });

  // Update patient queue (from admin)
  app.post("/api/patients", (req, res) => {
    globalPatients = req.body.patients;
    res.json({ success: true, count: globalPatients ? globalPatients.length : 0 });
  });

  // Vite development middleware vs Static Production build serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
