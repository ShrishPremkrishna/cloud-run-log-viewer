interface LogItemProps {
  log: {
    log: {
      severity?: string
      message: string
      module?: string
      file?: string
      line?: number
      type?: string
    }
    originalTimestamp: string
  }
}

export function LogItem({ log }: LogItemProps) {
  const logData = log.log

  const severityColors = {
    INFO: {
      border: "border-l-blue-500",
      badge: "bg-blue-900/50 text-blue-300 border-blue-500/30",
    },
    WARNING: {
      border: "border-l-yellow-500",
      badge: "bg-yellow-900/50 text-yellow-300 border-yellow-500/30",
    },
    ERROR: {
      border: "border-l-red-500",
      badge: "bg-red-900/50 text-red-300 border-red-500/30",
    },
    DEFAULT: {
      border: "border-l-gray-500",
      badge: "bg-gray-700/50 text-gray-300 border-gray-500/30",
    },
  }

  const colors =
    severityColors[logData.severity?.toUpperCase() as keyof typeof severityColors] || severityColors.DEFAULT

  return (
    <div
      className={`font-mono text-sm p-4 mb-3 bg-gray-800 border border-gray-700 rounded-lg shadow-sm transition-colors`}
    >
      <div className="flex items-center space-x-2 mb-2">
        <span className={`px-2 py-0.5 text-xs font-medium rounded border ${colors.badge}`}>{logData.severity || "LOG"}</span>
        {logData.type === "structured" && logData.module && (
          <span className="text-gray-400 text-xs">
            {logData.module} ({logData.file}:{logData.line})
          </span>
        )}
      </div>
      <pre className="whitespace-pre-wrap text-gray-300 text-xs leading-relaxed break-words">{logData.message}</pre>
      <div className="flex justify-end mt-2">
        <span className="text-gray-500 text-xs text-right">
          {new Date(log.originalTimestamp).toLocaleString()}
        </span>
      </div>
    </div>
  )
} 