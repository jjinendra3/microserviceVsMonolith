import express, { Request, Response } from "express";
import fetch from "node-fetch";
import { heavyTaskB } from "./heavy";

const app = express();
const PORT = Number(process.env.PORT) || 3002;

// When running via Docker, this will be http://service-a:3001
const SERVICE_A_BASE_URL =
  process.env.SERVICE_A_BASE_URL || "http://localhost:3001";

app.get("/composite", async (_req: Request, res: Response) => {
  const start = Date.now();

  try {
    const aStart = Date.now();
    const response = await fetch(`${SERVICE_A_BASE_URL}/workA`);
    const json = (await response.json()) as {
      resultA: number;
      timeMs: number;
    };
    const aTime = Date.now() - aStart;

    const b = heavyTaskB();
    const totalTimeMs = Date.now() - start;

    res.json({
      mode: "microservices",
      fromServiceA: json.resultA,
      serviceATimeMs: json.timeMs ?? aTime,
      resultB: b,
      totalTimeMs
    });
  } catch (err) {
    console.error("Error calling service A:", err);
    res.status(500).json({ error: "Failed to call service A" });
  }
});

app.get("/", (_req, res) => {
  res.send("Service B TS running. Try GET /composite");
});

app.listen(PORT, () => {
  console.log(`Service B listening on port ${PORT}`);
});
