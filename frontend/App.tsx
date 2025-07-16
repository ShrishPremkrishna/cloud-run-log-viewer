"use client"

import { useEffect, useState, useRef } from "react"
import { LiveLogPanel } from "./components/LiveLogPanel"
import { AnalysisHub } from "./components/AnalysisHub"
import { AgentInstancesPanel } from "./components/AgentInstancesPanel"

interface AgentInstance {
  id: string
  timestamp: string
  status: "SUCCESS" | "FAILURE" | "IN_PROGRESS"
  email?: string
  details?: {
    inputEmail: string
    agentResponse: string
    toolsUsed: string[]
  }
  logs?: any[]
}

export default function App() {
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [historicalLoaded, setHistoricalLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hideNoNewEmails, setHideNoNewEmails] = useState(false)
  const [severityFilter, setSeverityFilter] = useState<string[]>(["INFO", "WARNING", "ERROR"])
  const [searchFilter, setSearchFilter] = useState("")
  const [agentInstances, setAgentInstances] = useState<AgentInstance[]>([])
  const [selectedInstance, setSelectedInstance] = useState<AgentInstance | null>(null)
  const [showingInstanceLogs, setShowingInstanceLogs] = useState(false)
  const [selectedService, setSelectedService] = useState<'hi' | 'testing'>('hi')
  const wsRef = useRef<WebSocket | null>(null)
  const connectionIdRef = useRef(0)

  useEffect(() => {
    let reconnectTimeout: NodeJS.Timeout;
    connectionIdRef.current += 1;
    const thisConnectionId = connectionIdRef.current;

    // Cleanup previous ws if any
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      wsRef.current.close();
    }

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname === 'localhost' ? 'localhost:5001' : window.location.host;
    const wsUrl = `${protocol}//${host}?service=${selectedService}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (connectionIdRef.current !== thisConnectionId) return;
      console.log("WebSocket connected");
      setLoading(false);
      setError(null);
    };

    ws.onmessage = (event) => {
      if (connectionIdRef.current !== thisConnectionId) return;
      try {
        const message = JSON.parse(event.data);
        switch (message.type) {
          case 'HISTORICAL_LOGS': {
            setLogs(message.payload);
            setHistoricalLoaded(true);
            break;
          }
          case 'LOG_STREAM':
            setLogs((prevLogs) => {
              const seen = new Set();
              const allLogs = [...message.payload, ...prevLogs];
              const deduped = allLogs.filter((log) => {
                const key = log.originalTimestamp + '|' + (log.log?.message || '');
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
              });
              return deduped;
            });
            break;
          case 'ALL_INSTANCES':
            setAgentInstances(message.payload);
            break;
          case 'INSTANCE_UPDATE':
            setAgentInstances(prevInstances => {
              const existingIndex = prevInstances.findIndex(inst => inst.id === message.payload.id);
              if (existingIndex > -1) {
                const newInstances = [...prevInstances];
                newInstances[existingIndex] = message.payload;
                return newInstances;
              } else {
                return [message.payload, ...prevInstances];
              }
            });
            break;
          default:
            console.warn("Unknown message type received:", message.type);
        }
      } catch (e) {
        console.error("Failed to parse message data:", e);
      }
    };

    ws.onerror = (err) => {
      if (connectionIdRef.current !== thisConnectionId) return;
      console.error("WebSocket error:", err);
      setError("Connection to log stream failed. Will attempt to reconnect.");
      setLoading(false);
      ws.close();
    };

    ws.onclose = () => {
      if (connectionIdRef.current !== thisConnectionId) return;
      console.log("WebSocket connection closed. Reconnecting in 5 seconds...");
      setError("Connection lost. Attempting to reconnect...");
      setLoading(false);
      reconnectTimeout = setTimeout(() => {
        if (connectionIdRef.current === thisConnectionId) {
          // Only reconnect if this is still the latest connection
          // (prevents reconnecting after a service switch)
          wsRef.current = null;
          connectionIdRef.current = thisConnectionId;
          // re-run effect
          setSelectedService((s) => s);
        }
      }, 5000);
    };

    return () => {
      clearTimeout(reconnectTimeout);
      if (wsRef.current) {
        wsRef.current.onopen = null;
        wsRef.current.onmessage = null;
        wsRef.current.onerror = null;
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [selectedService]);

  if (loading || !historicalLoaded) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center text-gray-400">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Loading last 1000 logs...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-6 max-w-md">
          <h2 className="text-red-400 font-semibold mb-2">Connection Error</h2>
          <p className="text-gray-300">{error}</p>
        </div>
      </div>
    )
  }

  // Derived logs to show in LiveLogPanel
  const logsToShow = showingInstanceLogs && selectedInstance && selectedInstance.logs ? selectedInstance.logs.slice().reverse() : logs;

  // Handler to toggle severity
  const toggleSeverity = (level: string) => {
    setSeverityFilter((prev) =>
      prev.includes(level)
        ? prev.filter((l) => l !== level)
        : [...prev, level]
    );
  };

  // Handler for switching services
  const handleServiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newService = e.target.value as 'hi' | 'testing';
    setSelectedService(newService);
    setLogs([]);
    setAgentInstances([]);
    setSelectedInstance(null);
    setShowingInstanceLogs(false);
    setLoading(true);
    setHistoricalLoaded(false);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">AI Email Agent Dashboard</h1>
            <p className="text-gray-400 text-sm mt-1">Real-time diagnostic and analysis platform</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-300">Live</span>
            </div>
            <select
              value={selectedService}
              onChange={handleServiceChange}
              className="ml-4 px-3 py-1.5 bg-gray-700 border border-gray-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="hi">Production (hi)</option>
              <option value="testing">Testing</option>
            </select>
            <span className="text-xs text-gray-400 ml-2">Service: <span className="font-mono text-blue-300">{selectedService}</span></span>
          </div>
        </div>
      </header>

      {/* Three Panel Layout */}
      <div className="flex h-[calc(100vh-80px)]">
        {/* Panel 1: Live Log Stream (smaller) */}
        <div className="basis-1/4 min-w-0">
          <LiveLogPanel
            logs={logsToShow}
            searchFilter={searchFilter}
            setSearchFilter={setSearchFilter}
            severityFilter={severityFilter}
            toggleSeverity={toggleSeverity}
            hideNoNewEmails={hideNoNewEmails}
            setHideNoNewEmails={setHideNoNewEmails}
            isFiltered={showingInstanceLogs && selectedInstance != null}
            onShowAllLogs={() => setShowingInstanceLogs(false)}
          />
        </div>

        {/* Panel 2: Analysis Hub (larger) */}
        <div className="flex-1 min-w-0">
          <AnalysisHub selectedInstance={selectedInstance} />
        </div>

        {/* Panel 3: Agent Instances (smaller) */}
        <div className="basis-1/4 min-w-0">
          <AgentInstancesPanel
            instances={agentInstances}
            selectedInstance={selectedInstance}
            onSelectInstance={(instance) => {
              setSelectedInstance(instance);
              setShowingInstanceLogs(!!instance);
            }}
          />
        </div>
      </div>
    </div>
  )
} 