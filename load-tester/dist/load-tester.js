"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_fetch_1 = __importDefault(require("node-fetch"));
function computeStats(samples) {
    if (samples.length === 0) {
        throw new Error("No samples collected");
    }
    const sorted = [...samples].sort((a, b) => a - b);
    const count = sorted.length;
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const sum = sorted.reduce((acc, v) => acc + v, 0);
    const avg = sum / count;
    const p = (q) => {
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
async function runLoadTest(url, totalRequests, concurrency) {
    console.log(`\nStarting load test:\nURL=${url}\nTotal Requests=${totalRequests}\nConcurrency=${concurrency}\n`);
    let inFlight = 0;
    let sent = 0;
    const latencies = [];
    async function worker(id) {
        while (true) {
            const current = sent;
            if (current >= totalRequests)
                break;
            sent++;
            const start = Date.now();
            try {
                const res = await (0, node_fetch_1.default)(url);
                await res.text(); // ignore body, just consume
                const ms = Date.now() - start;
                latencies.push(ms);
            }
            catch (err) {
                console.error(`Worker ${id} request error:`, err.message);
            }
            finally {
                inFlight--;
            }
        }
    }
    const workers = [];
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
// CLI usage: node dist/load-tester.js <url> [totalRequests] [concurrency]
// Example:   node dist/load-tester.js http://localhost:3000/composite 100 20
(async () => {
    const url = process.argv[2] || "http://localhost:3000/composite";
    const totalRequests = Number(process.argv[3] || 50);
    const concurrency = Number(process.argv[4] || 10);
    await runLoadTest(url, totalRequests, concurrency);
})();
