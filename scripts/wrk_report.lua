-- ══════════════════════════════════════════════════════════════════
-- scripts/wrk_report.lua — Lua script for wrk downtime measurement
-- ══════════════════════════════════════════════════════════════════
-- Counts every response and categorises by HTTP status code.
-- Calculates estimated downtime from failed (non-2xx) responses.
-- ══════════════════════════════════════════════════════════════════

local total_requests  = 0
local success_count   = 0
local fail_count      = 0
local status_counts   = {}

-- Called for every HTTP response received
function response(status, headers, body)
  total_requests = total_requests + 1
  status_counts[status] = (status_counts[status] or 0) + 1

  if status >= 200 and status < 400 then
    success_count = success_count + 1
  else
    fail_count = fail_count + 1
  end
end

-- Called once at the end of the wrk run
function done(summary, latency, requests)
  local duration_secs = summary.duration / 1e6  -- microseconds → seconds
  local throughput     = total_requests / duration_secs
  local downtime_secs  = fail_count / throughput
  local downtime_ms    = downtime_secs * 1000

  io.write("\n")
  io.write("══════════════════════════════════════════════════\n")
  io.write("           DOWNTIME MEASUREMENT RESULTS\n")
  io.write("══════════════════════════════════════════════════\n")
  io.write(string.format("  Total Requests   : %d\n",    total_requests))
  io.write(string.format("  Successful (2xx) : %d\n",    success_count))
  io.write(string.format("  Failed (non-2xx) : %d\n",    fail_count))
  io.write(string.format("  Success Rate     : %.4f%%\n", (success_count / total_requests) * 100))
  io.write(string.format("  Avg Throughput   : %.2f req/sec\n", throughput))
  io.write(string.format("  Measured Downtime: %.2f ms\n", downtime_ms))
  io.write("══════════════════════════════════════════════════\n")
  io.write("\n  Response breakdown by status code:\n")
  for code, count in pairs(status_counts) do
    io.write(string.format("    HTTP %d : %d requests\n", code, count))
  end
  io.write("══════════════════════════════════════════════════\n")
end
