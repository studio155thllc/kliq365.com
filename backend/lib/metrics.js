/**
 * Lightweight in-process metrics for /api/metrics (per instance).
 * Use with load-balancer health + APM later; no external dependency.
 */

const startedAt = Date.now();

const counters = {
  http_requests_total: 0,
  feed_cache_hits: 0,
  feed_cache_misses: 0,
  feed_reads: 0,
  posts_created: 0,
  users_list_reads: 0,
  errors_5xx: 0,
};

function inc(name, by = 1) {
  if (counters[name] == null) counters[name] = 0;
  counters[name] += by;
}

function snapshot() {
  const mem = process.memoryUsage();
  return {
    uptime_sec: Math.round((Date.now() - startedAt) / 1000),
    pid: process.pid,
    node: process.version,
    region:
      process.env.REGION ||
      process.env.FLY_REGION ||
      process.env.VERCEL_REGION ||
      process.env.AWS_REGION ||
      null,
    counters: { ...counters },
    memory: {
      rss_mb: Math.round(mem.rss / 1048576),
      heap_used_mb: Math.round(mem.heapUsed / 1048576),
      heap_total_mb: Math.round(mem.heapTotal / 1048576),
    },
  };
}

/** Express middleware — count requests + 5xx. Mount early under /api. */
function metricsMiddleware(req, res, next) {
  inc('http_requests_total');
  res.on('finish', () => {
    if (res.statusCode >= 500) inc('errors_5xx');
  });
  next();
}

/** Prometheus text exposition (v0.0.4) built from the in-process snapshot. */
function prometheus() {
  const s = snapshot();
  const lines = [];
  const g = (name, help, value) => {
    lines.push(`# HELP ${name} ${help}`);
    lines.push(`# TYPE ${name} gauge`);
    lines.push(`${name} ${value}`);
  };
  const c = (name, help, value) => {
    lines.push(`# HELP ${name} ${help}`);
    lines.push(`# TYPE ${name} counter`);
    lines.push(`${name} ${value}`);
  };
  g('kliq_uptime_seconds', 'Process uptime in seconds.', s.uptime_sec);
  g('kliq_memory_rss_bytes', 'Resident set size in bytes.', s.memory.rss_mb * 1048576);
  g('kliq_memory_heap_used_bytes', 'Heap used in bytes.', s.memory.heap_used_mb * 1048576);
  g('kliq_memory_heap_total_bytes', 'Heap total in bytes.', s.memory.heap_total_mb * 1048576);
  for (const [k, v] of Object.entries(s.counters)) {
    c(`kliq_${k}`, `Counter: ${k}.`, v);
  }
  return `${lines.join('\n')}\n`;
}

module.exports = { inc, snapshot, prometheus, metricsMiddleware };
