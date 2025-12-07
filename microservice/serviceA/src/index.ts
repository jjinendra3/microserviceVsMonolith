import express, { Request, Response } from "express";
import { heavyTaskA } from "./heavy";

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.get("/workA", (_req: Request, res: Response) => {
  const start = Date.now();
  const result = heavyTaskA();
  const timeMs = Date.now() - start;

  res.json({
    service: "service-a",
    resultA: result,
    timeMs
  });
});

app.get("/", (_req, res) => {
  res.send("Service A TS running. Try GET /workA");
});

app.listen(PORT, () => {
  console.log(`Service A listening on port ${PORT}`);
});
