"use client"
import { Search, Filter } from "lucide-react"
import { LogItem } from "./LogItem"

interface LiveLogPanelProps {
  logs: any[]
  searchFilter: string
  setSearchFilter: (value: string) => void
  severityFilter: string[]
  toggleSeverity: (level: string) => void
  hideNoNewEmails: boolean
  setHideNoNewEmails: (value: boolean) => void
  isFiltered?: boolean
  onShowAllLogs?: () => void
}

export function LiveLogPanel({
  logs,
  searchFilter,
  setSearchFilter,
  severityFilter,
  toggleSeverity,
  hideNoNewEmails,
  setHideNoNewEmails,
  isFiltered,
  onShowAllLogs,
}: LiveLogPanelProps) {
  const filteredLogs = logs.filter((log) => {
    if (hideNoNewEmails && log.log.message.includes("No new emails to process.")) {
      return false
    }
    if (severityFilter.length > 0 && !severityFilter.includes(log.log.severity?.toUpperCase())) {
      return false
    }
    if (searchFilter && !log.log.message.toLowerCase().includes(searchFilter.toLowerCase())) {
      return false
    }
    return true
  })

  return (
    <div className="flex flex-col h-full bg-estate-white border-r border-estate-light transition-colors duration-200">
      {/* Header */}
      <div className="p-4 border-b border-estate-light bg-estate-light-gray transition-colors duration-200">
        <h2 className="text-lg font-semibold text-estate-primary mb-4 flex items-center transition-colors duration-200 dark:neon-text">
          <Filter className="w-5 h-5 mr-2" />
          Live Log Stream
        </h2>

        {/* Search Input */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-estate-secondary w-4 h-4 transition-colors duration-200 dark:text-estate-green-primary dark:neon-text" />
          <input
            type="text"
            placeholder="Search logs..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-estate-white border border-estate-medium rounded-lg text-estate-primary placeholder-estate-secondary focus:outline-none focus:ring-2 focus:ring-estate-green-primary focus:border-estate-green-primary transition-colors duration-200 dark:neon-focus"
          />
        </div>

        {/* Severity Filter */}
        <div className="flex flex-wrap gap-2 mb-3">
          {["INFO", "WARNING", "ERROR"].map((level) => (
            <button
              key={level}
              onClick={() => toggleSeverity(level)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all border duration-200 ${
                severityFilter.includes(level)
                  ? "bg-estate-green-primary text-estate-white shadow-lg border-estate-green-primary dark:active-neon"
                  : "bg-estate-white text-estate-primary hover:bg-estate-light-gray border-estate-medium dark:neon-border dark:neon-hover"
              }`}
            >
              {level}
            </button>
          ))}
        </div>

        {/* Hide Filter */}
        <label className="flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={hideNoNewEmails}
            onChange={(e) => setHideNoNewEmails(e.target.checked)}
            className="w-4 h-4 text-estate-green-primary bg-estate-white border-estate-medium rounded focus:ring-estate-green-primary transition-colors duration-200 dark:neon-focus"
          />
          <span className="ml-2 text-sm text-estate-primary transition-colors duration-200">Hide "No new emails"</span>
        </label>


      </div>

      {/* Log Stream */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-2 space-y-1">
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log, idx) => <LogItem key={idx} log={log} />)
          ) : (
            <div className="text-center py-12 text-estate-secondary transition-colors duration-200">
              <Filter className="w-12 h-12 mx-auto mb-4 opacity-50 dark:text-estate-green-primary dark:neon-text" />
              <p>No logs match your filters</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 