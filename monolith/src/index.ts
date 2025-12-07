import express, { Request, Response } from "express";
import { heavyTaskA, heavyTaskB } from "./heavy";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.get("/composite", (_req: Request, res: Response) => {
  const start = Date.now();

  const a = heavyTaskA(); 
  const b = heavyTaskB();

  const timeMs = Date.now() - start;

  res.json({
    mode: "monolith",
    resultA: a,
    resultB: b,
    totalTimeMs: timeMs
  });
});

app.get("/", (_req, res) => {
  res.send("Monolith TS running. Try GET /composite");
});

app.listen(PORT, () => {
  console.log(`Monolith listening on port ${PORT}`);
});
