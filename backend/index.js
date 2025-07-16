// backend/index.js

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { Logging } = require("@google-cloud/logging");
const path = require("path");
const http = require("http");
const WebSocket = require("ws");

const app = express();
app.use(cors());
app.use(express.json());

// --- State Management ---
const MAX_COMPLETED_INSTANCES = 200;
const activeInstancesByService = { hi: {}, testing: {} }; // serviceKey -> { instanceId: instance }
const completedInstancesByService = { hi: [], testing: [] }; // serviceKey -> [instance]

// --- Log Parsing Regex ---
// Captures the email ID from a start log
const START_LOG_REGEX = /Processing email with ID: (\S+)/;
// Captures the email ID from an end log
const END_LOG_REGEX = /Successfully updated last processed Gmail message ID for .* to: (\S+)/;

// --- Regex for parsing instance details (NEW & IMPROVED) ---
const INPUT_EMAIL_REGEX = /Executing tool: extract_all with args: \{'body': '(.*?)'\}/s;
const AGENT_RESPONSE_REGEX = /\(email_processor\.py:228\) - (.*)/;
const TOOLS_USED_REGEX = /Actions taken: \[(.*?)\]/;


// Serve static files from the dist directory (built frontend)
app.use(express.static(path.join(__dirname, "../dist")));

const projectId = process.env.GCP_PROJECT_ID;
const SERVICE_NAMES = {
  hi: process.env.GCP_CLOUD_RUN_SERVICE_NAME_HI || 'hi',
  testing: process.env.GCP_CLOUD_RUN_SERVICE_NAME_TESTING || 'testing',
};
const DEFAULT_SERVICE = 'hi';
const keyPath = path.resolve(process.env.GCP_KEY_PATH);

// Create a new Logging client with the service account credentials
const logging = new Logging({
  projectId,
  keyFilename: keyPath,
});

// Create HTTP server
const server = http.createServer(app);

// Create WebSocket server
const wss = new WebSocket.Server({ server });

// Store connected WebSocket clients and their selected service
const clientServiceMap = new Map(); // ws -> serviceKey
const serviceClientsMap = { hi: new Set(), testing: new Set() };

// --- Fetch the most recent 1000 logs (no time filter) ---
async function fetchHistoricalLogs(serviceKey) {
  const serviceName = SERVICE_NAMES[serviceKey] || SERVICE_NAMES[DEFAULT_SERVICE];
  let filter;
  if (serviceName) {
    filter = `resource.type=\"cloud_run_revision\" AND resource.labels.service_name=\"${serviceName}\"`;
  } else {
    filter = `logName=\"projects/${projectId}/logs/run.googleapis.com%2Frequests\"`;
  }
  try {
    const [entries] = await logging.getEntries({
      filter,
      orderBy: 'timestamp desc',
      pageSize: 1000, // most recent 1000 logs
    });
    // Do NOT reverse; keep newest-first
    return entries.map((logEntry) => {
      const plainLogEntry = JSON.parse(JSON.stringify(logEntry));
      const rawMessage = plainLogEntry.textPayload ||
        (plainLogEntry.jsonPayload ? JSON.stringify(logEntry.jsonPayload, null, 2) : null);
      if (!rawMessage) return null;
      let timestamp;
      if (plainLogEntry.timestamp && plainLogEntry.timestamp.seconds) {
        timestamp = new Date(
          plainLogEntry.timestamp.seconds * 1000 +
          (plainLogEntry.timestamp.nanos || 0) / 1000000
        );
      } else {
        timestamp = new Date();
      }
      const parsedLog = parseLogMessage(rawMessage);
      return {
        log: parsedLog,
        originalTimestamp: timestamp.toISOString(),
        severity: plainLogEntry.severity || "DEFAULT",
        rawMessage: rawMessage,
      };
    }).filter(Boolean);
  } catch (err) {
    console.error("Failed to fetch historical logs:", err);
    return [];
  }
}

// --- Per-connection state for service selection ---
wss.on("connection", async (ws, req) => {
  // Parse service from query param (?service=hi or ?service=testing)
  const url = new URL(req.url, `http://${req.headers.host}`);
  const serviceKey = ["hi", "testing"].includes(url.searchParams.get("service")) ? url.searchParams.get("service") : DEFAULT_SERVICE;

  console.log(`New WebSocket connection for service: ${serviceKey}`);
  clientServiceMap.set(ws, serviceKey);
  serviceClientsMap[serviceKey].add(ws);

  // When a new client connects, send them the current state of completed instances for their service
  if (completedInstancesByService[serviceKey].length > 0) {
    ws.send(JSON.stringify({ type: 'ALL_INSTANCES', payload: completedInstancesByService[serviceKey] }));
  }

  // Send historical logs for the selected service
  try {
    const historicalLogs = await fetchHistoricalLogs(serviceKey);
    if (historicalLogs.length > 0) {
      ws.send(JSON.stringify({ type: 'HISTORICAL_LOGS', payload: historicalLogs }));
    }
  } catch (e) {
    console.error("Error sending historical logs:", e);
  }

  // Send a heartbeat to keep connection alive
  const heartbeat = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.ping();
    }
  }, 30000);

  ws.on("close", () => {
    console.log("WebSocket connection closed");
    const svc = clientServiceMap.get(ws);
    if (svc) serviceClientsMap[svc].delete(ws);
    clientServiceMap.delete(ws);
    clearInterval(heartbeat);
  });

  ws.on("error", (error) => {
    console.error("WebSocket error:", error);
    const svc = clientServiceMap.get(ws);
    if (svc) serviceClientsMap[svc].delete(ws);
    clientServiceMap.delete(ws);
    clearInterval(heartbeat);
  });
});

// Function to broadcast messages to all clients for a given service
function broadcastToService(serviceKey, message) {
  const data = JSON.stringify(message);
  serviceClientsMap[serviceKey].forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

// --- Streaming logs per service (for all clients) ---
function startLogStreamForService(serviceKey) {
  const serviceName = SERVICE_NAMES[serviceKey];
  if (!serviceName) return;
  let filter = `resource.type="cloud_run_revision" AND resource.labels.service_name="${serviceName}"`;
  const logStream = logging
    .tailEntries({
      resourceNames: [`projects/${projectId}`],
      filter: filter,
    })
    .on("error", (err) => {
      console.error(`Log stream error for service ${serviceKey}:`, err);
      // Restart stream after delay
      setTimeout(() => startLogStreamForService(serviceKey), 5000);
    })
    .on("data", (entry) => {
      const logs = (entry.entries || [])
        .map((logEntry) => {
          const plainLogEntry = JSON.parse(JSON.stringify(logEntry));
          const rawMessage = plainLogEntry.textPayload || 
              (plainLogEntry.jsonPayload ? JSON.stringify(logEntry.jsonPayload, null, 2) : null);
          if (!rawMessage) {
            return null;
          }
          let timestamp;
          if (plainLogEntry.timestamp && plainLogEntry.timestamp.seconds) {
            timestamp = new Date(
              plainLogEntry.timestamp.seconds * 1000 +
                (plainLogEntry.timestamp.nanos || 0) / 1000000
            );
          } else {
            timestamp = new Date();
          }
          const parsedLog = parseLogMessage(rawMessage);
          return {
            log: parsedLog,
            originalTimestamp: timestamp.toISOString(),
            severity: plainLogEntry.severity || "DEFAULT",
            rawMessage: rawMessage,
          };
        })
        .filter(Boolean);
      if (logs.length > 0) {
        broadcastToService(serviceKey, { type: 'LOG_STREAM', payload: logs });
        processLogsForInstances(logs, serviceKey);
      }
    });
}

/**
 * Processes logs based on a simple, time-based window, assuming only one
 * agent instance can be active at a time.
 * @param {Array<Object>} logs The incoming logs to process.
 * @param {string} serviceKey The service key for broadcasting updates.
 */
function processLogsForInstances(logs, serviceKey) {
  const activeInstances = activeInstancesByService[serviceKey];
  const completedInstances = completedInstancesByService[serviceKey];
  logs.forEach(log => {
    const startMatch = log.rawMessage.match(START_LOG_REGEX);
    const endMatch = log.rawMessage.match(END_LOG_REGEX);

    // Since we assume only one instance runs at a time, we can get the single active one.
    const activeInstanceId = Object.keys(activeInstances)[0];
    const activeInstance = activeInstances[activeInstanceId];

    if (startMatch) {
      // --- START of a new instance ---
      const id = startMatch[1];
      // If an instance is already running, something is wrong with the "single instance" assumption.
      // We'll log a warning but proceed by replacing the old instance to stay resilient.
      if (activeInstance) {
        console.warn(`[WARNING] New instance ${id} started while instance ${activeInstance.id} was already active. The old instance will be discarded.`);
      }
      const newInstance = {
        id: id,
        timestamp: log.originalTimestamp,
        status: 'IN_PROGRESS',
        logs: [log], // Start with the first log
        email: 'unknown',
      };
      // Clear any old active instance and start fresh.
      Object.keys(activeInstances).forEach(key => delete activeInstances[key]);
      activeInstances[id] = newInstance;
      // Broadcast the new instance so the UI can track it immediately.
      broadcastToService(serviceKey, { type: 'INSTANCE_UPDATE', payload: { id: newInstance.id, timestamp: newInstance.timestamp, status: newInstance.status, logs: [] } });
    } else if (endMatch) {
      // --- END of an instance ---
      const id = endMatch[1];
      // We only care if the end log matches the currently active instance.
      if (activeInstance && activeInstance.id === id) {
        activeInstance.logs.push(log); // Add the final log
        activeInstance.status = 'SUCCESS';
        // IMPORTANT: Sort all logs by timestamp before parsing to handle out-of-order delivery
        activeInstance.logs.sort((a, b) => new Date(a.originalTimestamp) - new Date(b.originalTimestamp));
        activeInstance.details = parseInstanceDetails(activeInstance.logs);
        completedInstances.unshift(activeInstance);
        if (completedInstances.length > MAX_COMPLETED_INSTANCES) {
          completedInstances.pop();
        }
        delete activeInstances[id];
        broadcastToService(serviceKey, { type: 'INSTANCE_UPDATE', payload: activeInstance });
      }
    } else if (activeInstance) {
      // --- An intermediate log ---
      // If there's an active instance, append the log to it. No questions asked.
      activeInstance.logs.push(log);
    }
    // If a log arrives and it's not a start, and there's no active instance, we discard it.
    // This is the expected behavior in this simplified model.
  });
}

/**
 * Parses a completed instance's logs to extract details for the UI.
 * @param {Array<Object>} logs - The collected logs for a single instance.
 * @returns {Object} An object containing extracted details.
 */
function parseInstanceDetails(logs) {
    const details = {
        inputEmail: "Not found",
        agentResponse: "Not found",
        toolsUsed: []
    };

    const allLogText = logs.map(l => l.rawMessage).join('\n');
    
    // Extract Input Email
    const emailMatch = allLogText.match(INPUT_EMAIL_REGEX);
    if (emailMatch && emailMatch[1]) {
        // The captured string is already a proper string with newlines,
        // but let's clean it up from potential double-escapes from JSON.
        details.inputEmail = emailMatch[1].replace(/\\r\\n/g, '\\n').replace(/\\'/g, "'");
    }

    // Extract Agent Response
    const responseMatch = allLogText.match(AGENT_RESPONSE_REGEX);
    if (responseMatch && responseMatch[1]) {
        details.agentResponse = responseMatch[1].trim();
    }

    // Extract all tools used
    const toolsMatch = allLogText.match(TOOLS_USED_REGEX);
    if (toolsMatch && toolsMatch[1]) {
        details.toolsUsed = toolsMatch[1]
            .split(',')
            .map(tool => tool.replace(/'/g, "").replace("Called ", "").trim());
    }
    
    return details;
}


// Keep SSE endpoint for backward compatibility
app.get("/logs", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  let filter;
  if (SERVICE_NAMES[DEFAULT_SERVICE]) {
    // This filter gets ALL logs from a specific service, including requests, stdout, and stderr.
    filter = `resource.type="cloud_run_revision" AND resource.labels.service_name="${SERVICE_NAMES[DEFAULT_SERVICE]}"`;
  } else {
    // This is the old filter, which only gets request logs from ALL services.
    filter = `logName="projects/${projectId}/logs/run.googleapis.com%2Frequests"`;
  }

  const logStream = logging
    .tailEntries({
        resourceNames: [`projects/${projectId}`],
      filter: filter,
    })
    .on("error", (err) => {
      console.error("Log stream error:", err);
      res.end();
    })
    .on("data", (entry) => {
      const logs = (entry.entries || [])
        .map((logEntry) => {
          // The logEntry object from the library is not a plain object.
          // We must serialize and deserialize it to access its properties reliably.
          const plainLogEntry = JSON.parse(JSON.stringify(logEntry));

          // --- FIX: Prioritize textPayload, but fall back to stringified jsonPayload ---
          // This prevents logs (especially structured ones) from being dropped.
          const rawMessage = plainLogEntry.textPayload || 
              (plainLogEntry.jsonPayload ? JSON.stringify(plainLogEntry.jsonPayload, null, 2) : null);

          // We only care about logs that have some form of content.
          if (!rawMessage) {
            return null;
          }

          let timestamp;
          if (plainLogEntry.timestamp && plainLogEntry.timestamp.seconds) {
            timestamp = new Date(
              plainLogEntry.timestamp.seconds * 1000 +
                (plainLogEntry.timestamp.nanos || 0) / 1000000
            );
          } else {
            timestamp = new Date();
          }

          return {
            log: parseLogMessage(rawMessage),
            originalTimestamp: timestamp.toISOString(),
            severity: plainLogEntry.severity || "DEFAULT",
          };
        })
        .filter(Boolean); // Filter out the logs we don't care about (the nulls).

      if (logs.length > 0) {
        res.write(`data: ${JSON.stringify(logs)}\n\n`);
  }
    });

  req.on("close", () => {
    logStream.destroy();
  });
});

const PORT = process.env.PORT || 5001;
console.log(`Attempting to start server on port: ${PORT}`);

// Start the server
server.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  console.log(`WebSocket server running on ws://localhost:${PORT}`);

  // Start log streaming for each service
  startLogStreamForService('hi');
  startLogStreamForService('testing');
});

// Catch-all handler: send back index.html for any non-API routes
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../dist/index.html"));
});

function parseLogMessage(message) {
  // Regex to capture structured log parts.
  const structuredLogRegex =
    /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2},\d{3}) - \[(.+)\] - ([\w\.]+) - \((.+):(\d+)\) - (.*)$/;

  const match = message.match(structuredLogRegex);

  if (match) {
    return {
      type: "structured",
      timestamp: match[1],
      severity: match[2],
      module: match[3],
      file: match[4],
      line: parseInt(match[5], 10),
      message: match[6].trim(),
    };
  }

  // Fallback for unstructured logs (like tracebacks or raw strings)
  return {
    type: "unstructured",
    message: message,
  };
}