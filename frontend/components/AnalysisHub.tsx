"use client"

import { useState } from "react"
import { Brain, ArrowRightLeft, MessageSquare, Mail, Wrench, Send } from "lucide-react"

interface AgentInstance {
  id: string;
  timestamp: string;
  status: "SUCCESS" | "FAILURE" | "IN_PROGRESS";
  email?: string;
  details?: {
    inputEmail: string;
    agentResponse: string;
    toolsUsed: string[];
  };
}

interface AnalysisHubProps {
  selectedInstance: AgentInstance | null
}

export function AnalysisHub({ selectedInstance }: AnalysisHubProps) {
  const [activeTab, setActiveTab] = useState("summary")
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "ai"; content: string }>>([])
  const [chatInput, setChatInput] = useState("")

  const tabs = [
    { id: "summary", label: "AI Summary", icon: Brain },
    { id: "io", label: "Input/Output", icon: ArrowRightLeft },
    { id: "chat", label: "Chat", icon: MessageSquare },
  ]

  const handleSendMessage = () => {
    if (!chatInput.trim()) return

    setChatMessages((prev) => [...prev, { role: "user", content: chatInput }])
    setChatInput("")

    // Simulate AI response
    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          role: "ai",
          content: `I can help you analyze the agent instance "${selectedInstance?.id}". What specific aspect would you like to explore?`,
        },
      ])
    }, 1000)
  }

  if (!selectedInstance) {
    return (
      <div className="flex flex-col h-full bg-estate-white border-r border-estate-light transition-colors duration-200">
        <div className="p-4 border-b border-estate-light bg-estate-light-gray transition-colors duration-200">
          <h2 className="text-lg font-semibold text-estate-primary transition-colors duration-200 dark:neon-text">Analysis Hub</h2>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-estate-secondary transition-colors duration-200">
            <Brain className="w-16 h-16 mx-auto mb-4 opacity-50 dark:text-estate-green-primary dark:neon-text" />
            <p className="text-lg mb-2">No Instance Selected</p>
            <p className="text-sm">Select an agent instance to begin analysis</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-estate-white border-r border-estate-light transition-colors duration-200">
      {/* Header with Tabs */}
      <div className="p-4 border-b border-estate-light bg-estate-light-gray transition-colors duration-200">
        <h2 className="text-lg font-semibold text-estate-primary mb-4 transition-colors duration-200 dark:neon-text">Analysis Hub</h2>
        <div className="flex space-x-1 bg-estate-white p-1 rounded-lg border border-estate-light transition-colors duration-200 dark:neon-border">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  activeTab === tab.id
                    ? "bg-estate-green-primary text-estate-white shadow-lg dark:active-neon"
                    : "text-estate-primary hover:text-estate-green-primary hover:bg-estate-light-gray dark:neon-hover"
                }`}
              >
                <Icon className="w-4 h-4 mr-2" />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "summary" && (
          <div className="space-y-4">
            <div className="bg-estate-white rounded-lg p-6 border border-estate-light shadow-sm transition-colors duration-200 dark:neon-border">
              <h3 className="text-estate-primary font-medium mb-4 flex items-center transition-colors duration-200 dark:neon-text">
                <Brain className="w-5 h-5 mr-2 text-estate-green-primary dark:neon-text" />
                AI-Generated Summary
              </h3>
              <div className="text-estate-primary leading-relaxed transition-colors duration-200">
                <p>
                  This agent instance processed an email request and successfully completed its task. The agent utilized
                  multiple tools including database queries and API calls to generate a comprehensive response.
                  Processing time was within normal parameters with no critical errors detected.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "io" && (
          <div className="space-y-4">
            {/* Input Email Card */}
            <div className="bg-estate-white rounded-lg p-6 border border-estate-light shadow-sm transition-colors duration-200 dark:neon-border">
              <h3 className="text-estate-primary font-medium mb-4 flex items-center transition-colors duration-200 dark:neon-text">
                <Mail className="w-5 h-5 mr-2 text-estate-green-primary dark:neon-text" />
                Input Email
              </h3>
              <div className="bg-estate-light-gray rounded-md p-4 font-mono text-sm text-estate-primary max-h-60 overflow-y-auto transition-colors duration-200 dark:neon-border">
                <pre className="whitespace-pre-wrap">
                  {selectedInstance.details?.inputEmail || "No input email found."}
                </pre>
              </div>
            </div>

            {/* Agent Response Card */}
            <div className="bg-estate-white rounded-lg p-6 border border-estate-light shadow-sm transition-colors duration-200 dark:neon-border">
              <h3 className="text-estate-primary font-medium mb-4 flex items-center transition-colors duration-200 dark:neon-text">
                <ArrowRightLeft className="w-5 h-5 mr-2 text-estate-green-primary dark:neon-text" />
                Agent Response
              </h3>
              <div className="bg-estate-light-gray rounded-md p-4 font-mono text-sm text-estate-primary max-h-60 overflow-y-auto transition-colors duration-200 dark:neon-border">
                <pre className="whitespace-pre-wrap">
                  {selectedInstance.details?.agentResponse || "No agent response found."}
                </pre>
              </div>
            </div>

            {/* Tools Used Card */}
            <div className="bg-estate-white rounded-lg p-6 border border-estate-light shadow-sm transition-colors duration-200 dark:neon-border">
              <h3 className="text-estate-primary font-medium mb-4 flex items-center transition-colors duration-200 dark:neon-text">
                <Wrench className="w-5 h-5 mr-2 text-estate-accent-yellow dark:neon-text" />
                Tools Used
              </h3>
              <div className="flex flex-wrap gap-2">
                {selectedInstance.details?.toolsUsed && selectedInstance.details.toolsUsed.length > 0 ? (
                  selectedInstance.details.toolsUsed.map((tool) => (
                    <span
                      key={tool}
                      className="px-3 py-1 bg-estate-light-gray text-estate-primary rounded-full text-sm font-mono border border-estate-light transition-colors duration-200 dark:neon-border dark:neon-text"
                    >
                      {tool}
                    </span>
                  ))
                ) : (
                  <span className="text-estate-secondary text-sm transition-colors duration-200">No tools were used.</span>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "chat" && (
          <div className="flex flex-col h-full">
            {/* Messages */}
            <div className="flex-1 space-y-4 mb-4 overflow-y-auto">
              {chatMessages.length === 0 ? (
                <div className="text-center text-estate-secondary py-8 transition-colors duration-200">
                  <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50 dark:text-estate-green-primary dark:neon-text" />
                  <p>Start a conversation about this agent instance</p>
                </div>
              ) : (
                chatMessages.map((message, idx) => (
                  <div key={idx} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg transition-colors duration-200 ${
                        message.role === "user" ? "bg-estate-green-primary text-estate-white dark:neon-bg" : "bg-estate-light-gray text-estate-primary dark:neon-border"
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Chat Input */}
            <div className="flex space-x-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder="Ask about this agent instance..."
                className="flex-1 px-4 py-2 bg-estate-white border border-estate-medium rounded-lg text-estate-primary placeholder-estate-secondary focus:outline-none focus:ring-2 focus:ring-estate-green-primary focus:border-estate-green-primary transition-colors duration-200 dark:neon-focus"
              />
              <button
                onClick={handleSendMessage}
                className="px-4 py-2 bg-estate-green-primary text-estate-white rounded-lg hover:bg-estate-green-secondary transition-colors duration-200 dark:btn-neon"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
} 