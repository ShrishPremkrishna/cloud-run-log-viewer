"use client"
import { Clock, CheckCircle, XCircle, Loader } from "lucide-react"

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
}

interface AgentInstancesPanelProps {
  instances: AgentInstance[]
  selectedInstance: AgentInstance | null
  onSelectInstance: (instance: AgentInstance | null) => void
}

export function AgentInstancesPanel({ instances, selectedInstance, onSelectInstance }: AgentInstancesPanelProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "SUCCESS":
        return <CheckCircle className="w-4 h-4 text-green-500 transition-colors duration-200 dark:text-green-400 dark:neon-text" />
      case "FAILURE":
        return <XCircle className="w-4 h-4 text-red-500 transition-colors duration-200 dark:text-red-400 dark:neon-text" />
      case "IN_PROGRESS":
        return <Loader className="w-4 h-4 text-yellow-500 animate-spin transition-colors duration-200 dark:text-yellow-400 dark:neon-text" />
      default:
        return <Clock className="w-4 h-4 text-gray-500 transition-colors duration-200 dark:text-green-400 dark:neon-text" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "SUCCESS":
        return "border-green-500/30 bg-green-500/10 dark:neon-border dark:bg-green-500/5"
      case "FAILURE":
        return "border-red-500/30 bg-red-500/10 dark:neon-border dark:bg-red-500/5"
      case "IN_PROGRESS":
        return "border-yellow-500/30 bg-yellow-500/10 dark:neon-border dark:bg-yellow-500/5"
      default:
        return "border-gray-500/30 bg-gray-500/10 dark:neon-border"
    }
  }

  const getInstanceCardStyle = (instance: AgentInstance) => {
    const baseStyle = "p-4 rounded-lg border cursor-pointer transition-all duration-200 hover:bg-gray-100 dark:hover:bg-gray-800";
    
    if (selectedInstance?.id === instance.id) {
      return `${baseStyle} border-green-500 bg-green-500/10 shadow-lg dark:neon-glow dark:active-neon`;
    }
    
    // Apply status-specific colors
    if (instance.status === "SUCCESS") {
      return `${baseStyle} border-green-500/50 bg-green-500/5 dark:neon-border dark:bg-green-500/5 dark:neon-hover`;
    }
    
    if (instance.status === "IN_PROGRESS") {
      return `${baseStyle} border-yellow-500/50 bg-yellow-500/5 dark:neon-border dark:bg-yellow-500/5 dark:neon-hover`;
    }
    
    if (instance.status === "FAILURE") {
      return `${baseStyle} border-red-500/50 bg-red-500/5 dark:neon-border dark:bg-red-500/5 dark:neon-hover`;
    }
    
    return `${baseStyle} border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-900 dark:neon-hover`;
  }

  return (
    <div className="flex flex-col h-full bg-estate-white transition-colors duration-200">
      {/* Header */}
      <div className="p-4 border-b border-estate-light bg-estate-light-gray transition-colors duration-200">
        <h2 className="text-lg font-semibold text-estate-primary flex items-center transition-colors duration-200 dark:neon-text">
          <Clock className="w-5 h-5 mr-2" />
          Agent Instances
        </h2>
        <p className="text-sm text-estate-secondary mt-1 transition-colors duration-200">{instances.length} total runs</p>
      </div>

      {/* Instance List */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-2 space-y-2">
          {instances.length > 0 ? (
            instances.map((instance) => (
              <div
                key={instance.id}
                onClick={() => onSelectInstance(selectedInstance?.id === instance.id ? null : instance)}
                className={getInstanceCardStyle(instance)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(instance.status)}
                    <span className="text-estate-primary font-mono text-sm transition-colors duration-200 dark:neon-text">{instance.id}</span>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded transition-colors duration-200 ${
                      instance.status === "SUCCESS"
                        ? "bg-green-500/20 text-green-600 border border-green-500/30 dark:bg-green-500/20 dark:text-green-400 dark:border-green-500/30 dark:neon-bg"
                        : instance.status === "FAILURE"
                          ? "bg-red-500/20 text-red-600 border border-red-500/30 dark:bg-red-500/20 dark:text-red-400 dark:border-red-500/30 dark:neon-bg"
                          : instance.status === "IN_PROGRESS"
                            ? "bg-yellow-500/20 text-yellow-600 border border-yellow-500/30 dark:bg-yellow-500/20 dark:text-yellow-400 dark:border-yellow-500/30 dark:neon-bg"
                            : "bg-gray-500/20 text-gray-600 border border-gray-500/30 dark:bg-gray-500/20 dark:text-gray-400 dark:border-gray-500/30 dark:neon-bg"
                    }`}
                  >
                    {instance.status}
                  </span>
                </div>

                <div className="text-estate-secondary text-xs mb-1 transition-colors duration-200">{new Date(instance.timestamp).toLocaleString()}</div>

                {instance.email && <div className="text-estate-primary text-xs truncate transition-colors duration-200 dark:neon-text">{instance.email}</div>}
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-estate-secondary transition-colors duration-200">
              <Clock className="w-12 h-12 mx-auto mb-4 opacity-50 dark:text-estate-green-primary dark:neon-text" />
              <p>No agent instances yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 