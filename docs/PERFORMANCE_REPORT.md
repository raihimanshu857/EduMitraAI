# Performance measurements · 26 November 2026

Measurements used headless local Chrome, a loopback Vite server, Express, MongoDB replica set and Redis on the Windows development host. Samples are synthetic and have no WAN latency. The catalog sample used 20 public requests in five batches of four with an empty catalog. The final full-suite run recorded a median of 23.7 ms and sample p95 of 35.8 ms. This small read-only exercise gives no sustained throughput or production capacity estimate.

A desktop landing navigation at 1280 × 900 recorded an early LCP candidate at 392 ms and cumulative layout shift of 0.00165 through the measurement window. Production field LCP, INP and CLS at the 75th percentile remain unmeasured.

The initial production JavaScript entry fell from 655.47 kB to 498.64 kB uncompressed and from 205.93 kB to 154.53 kB gzip after deferring account and animation code. The optional Three.js scene remains 907.61 kB uncompressed and 245.49 kB gzip. A static poster displays independently. The scene caps pixel ratio and suspends animation offscreen. The build retains a large-chunk warning.

Public syllabus assembly now groups lessons by module in one traversal. Browser queries forward cancellation to fetch. HTTP request receipt and header limits are explicit, and completion logs record latency. Production memory profiling, large-course load and hosted WebSocket/SSE soak testing remain outstanding.
