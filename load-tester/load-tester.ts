import fetch from "node-fetch";

type Stats = {
  count: number;
  min: number;
  max: number;
  avg: number;
  p50: number;
  p95: number;
  p99: number;
};

function computeStats(samples: number[]): Stats {
  if (samples.length === 0) {
    throw new Error("No samples collected");
  }

  const sorted = [...samples].sort((a, b) => a - b);
  const count = sorted.length;
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avg = sum / count;

  const p = (q: number) => {
    const idx = Math.floor(q * count);
    return sorted[Math.min(idx, count - 1)];
  };

  return {
    count,
    min,
    max,
    avg,
    p50: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
  };
}

async function runLoadTest(
  url: string,
  totalRequests: number,
  concurrency: number
): Promise<void> {
  console.log(
    `\nStarting load test:\nURL=${url}\nTotal Requests=${totalRequests}\nConcurrency=${concurrency}\n`
  );

  let inFlight = 0;
  let sent = 0;
  const latencies: number[] = [];

  async function worker(id: number) {
    while (true) {
      const current = sent;
      if (current >= totalRequests) break;
      sent++;

      const start = Date.now();
      try {
        const res = await fetch(url);
        await res.text();
        const ms = Date.now() - start;
        latencies.push(ms);
      } catch (err) {
        console.error(`Worker ${id} request error:`, (err as Error).message);
      } finally {
        inFlight--;
      }
    }
  }

  const workers: Promise<void>[] = [];
  for (let i = 0; i < concurrency; i++) {
    inFlight++;
    workers.push(worker(i + 1));
  }

  const globalStart = Date.now();
  await Promise.all(workers);
  const totalTimeMs = Date.now() - globalStart;

  const stats = computeStats(latencies);

  console.log("----- Results -----");
  console.log(`Total time: ${totalTimeMs} ms`);
  console.log(`Requests completed: ${stats.count}`);
  console.log(`Throughput: ${(stats.count / (totalTimeMs / 1000)).toFixed(2)} req/s`);
  console.log(`Min latency: ${stats.min} ms`);
  console.log(`Avg latency: ${stats.avg.toFixed(2)} ms`);
  console.log(`P50 latency: ${stats.p50} ms`);
  console.log(`P95 latency: ${stats.p95} ms`);
  console.log(`P99 latency: ${stats.p99} ms`);
  console.log(`Max latency: ${stats.max} ms`);
}

(async () => {
  const url = process.argv[2] || "http://localhost:3000/composite";
  const totalRequests = Number(process.argv[3] || 50);
  const concurrency = Number(process.argv[4] || 10);

  await runLoadTest(url, totalRequests, concurrency);
})();
