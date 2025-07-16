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
      border: "border-l-estate-accent-green",
      badge: "bg-estate-accent-green/10 text-estate-accent-green border-estate-accent-green/30",
    },
    WARNING: {
      border: "border-l-estate-accent-yellow",
      badge: "bg-estate-accent-yellow/10 text-estate-accent-yellow border-estate-accent-yellow/30",
    },
    ERROR: {
      border: "border-l-estate-accent-red",
      badge: "bg-estate-accent-red/10 text-estate-accent-red border-estate-accent-red/30",
    },
    DEFAULT: {
      border: "border-l-estate-secondary",
      badge: "bg-estate-secondary/10 text-estate-secondary border-estate-secondary/30",
    },
  }

  const colors =
    severityColors[logData.severity?.toUpperCase() as keyof typeof severityColors] || severityColors.DEFAULT

  return (
    <div
      className={`font-mono text-sm p-4 mb-3 bg-estate-white border border-estate-light rounded-lg shadow-sm transition-all duration-200 ${colors.border}`}
    >
      <div className="flex items-center space-x-2 mb-2">
        <span className={`px-2 py-0.5 text-xs font-medium rounded border transition-colors duration-200 ${colors.badge}`}>{logData.severity || "LOG"}</span>
        {logData.type === "structured" && logData.module && (
          <span className="text-estate-secondary text-xs transition-colors duration-200">
            {logData.module} ({logData.file}:{logData.line})
          </span>
        )}
      </div>
      <pre className="whitespace-pre-wrap text-estate-primary text-xs leading-relaxed break-words transition-colors duration-200">{logData.message}</pre>
      <div className="flex justify-end mt-2">
        <span className="text-estate-secondary text-xs text-right transition-colors duration-200">
          {new Date(log.originalTimestamp).toLocaleString()}
        </span>
      </div>
    </div>
  )
} 