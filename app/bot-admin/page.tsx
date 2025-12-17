"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { Wifi, WifiOff, RefreshCw, ShoppingBag, ArrowLeft, CheckCircle, AlertCircle } from "lucide-react"

interface WebhookInfo {
  url: string
  has_custom_certificate: boolean
  pending_update_count: number
  last_error_date?: number
  last_error_message?: string
  max_connections?: number
  allowed_updates?: string[]
}

export default function BotAdminPage() {
  const logoUrl = process.env.NEXT_PUBLIC_LOGO_URL || ""
  const [webhookInfo, setWebhookInfo] = useState<WebhookInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [deployedUrl, setDeployedUrl] = useState("")
  const [generatedWebhookUrl, setGeneratedWebhookUrl] = useState("")

  useEffect(() => {
    if (typeof window !== "undefined") {
      const baseUrl = window.location.origin
      setDeployedUrl(baseUrl)
      setGeneratedWebhookUrl(`${baseUrl}/api/telegram-webhook`)
    }
    fetchWebhookStatus()
  }, [])

  useEffect(() => {
    if (deployedUrl) {
      const cleanUrl = deployedUrl.replace(/\/$/, "")
      setGeneratedWebhookUrl(`${cleanUrl}/api/telegram-webhook`)
    }
  }, [deployedUrl])

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [message])

  const fetchWebhookStatus = async () => {
    setLoading(true)
    setMessage(null)

    try {
      const res = await fetch("/api/telegram-setup")
      const data = await res.json()

      if (data.ok) {
        setWebhookInfo(data.result)
      } else {
        setMessage({ type: "error", text: data.description || "Failed to get webhook status" })
      }
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Unknown error" })
    } finally {
      setLoading(false)
    }
  }

  const updateWebhook = async () => {
    if (!generatedWebhookUrl) {
      setMessage({ type: "error", text: "Please enter a valid deployed URL" })
      return
    }

    setActionLoading("update")
    setMessage(null)

    try {
      const res = await fetch("/api/telegram-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhookUrl: generatedWebhookUrl }),
      })

      const data = await res.json()

      if (data.ok) {
        setMessage({ type: "success", text: "Webhook updated successfully!" })
        await fetchWebhookStatus()
      } else {
        setMessage({ type: "error", text: data.description || "Failed to set webhook" })
      }
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Unknown error" })
    } finally {
      setActionLoading(null)
    }
  }

  const disconnectWebhook = async () => {
    setActionLoading("disconnect")
    setMessage(null)

    try {
      const res = await fetch("/api/telegram-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhookUrl: "" }),
      })

      const data = await res.json()

      if (data.ok || data.result === true) {
        setMessage({ type: "success", text: "Webhook disconnected successfully!" })
        await fetchWebhookStatus()
      } else {
        setMessage({ type: "error", text: data.description || "Failed to disconnect webhook" })
      }
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Unknown error" })
    } finally {
      setActionLoading(null)
    }
  }

  const isConnected = webhookInfo?.url && webhookInfo.url.length > 0

  return (
    <main className="min-h-screen bg-[#050508] text-white overflow-hidden relative">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[300px] h-[300px] sm:w-[600px] sm:h-[600px] bg-gradient-to-br from-white/[0.03] to-transparent rounded-full blur-[80px] sm:blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[250px] h-[250px] sm:w-[500px] sm:h-[500px] bg-gradient-to-tl from-white/[0.02] to-transparent rounded-full blur-[80px] sm:blur-[100px]" />
      </div>

      <div
        className="fixed inset-0 -z-10 opacity-[0.015]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />

      <header className="w-full px-4 sm:px-6 py-4 sm:py-5 relative z-20 sticky top-0">
        <div className="max-w-4xl mx-auto">
          <div className="px-4 sm:px-6 py-4 sm:py-5 rounded-xl sm:rounded-2xl bg-white/[0.06] backdrop-blur-2xl border border-white/[0.1] shadow-[0_8px_32px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2 text-white/60 hover:text-white transition-colors">
                <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="text-sm sm:text-base font-medium">Back</span>
              </Link>
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/[0.08] flex items-center justify-center overflow-hidden">
                  {logoUrl ? (
                    <Image
                      src={logoUrl || "/placeholder.svg"}
                      alt="Scream eShop Logo"
                      width={36}
                      height={36}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/70" />
                  )}
                </div>
                <span className="font-aladdin font-semibold text-sm sm:text-base text-white/80">Scream eShop™</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="px-4 sm:px-6 py-8 sm:py-12 relative z-10">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight mb-2 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent font-nova-cut">
              Bot Admin
            </h1>
            <p className="text-sm sm:text-base text-white/40">Configure your Telegram bot webhook connection</p>
          </div>

          {message && (
            <div
              className={`p-4 rounded-xl flex items-center gap-3 ${
                message.type === "error"
                  ? "bg-red-500/10 border border-red-500/20"
                  : "bg-green-500/10 border border-green-500/20"
              }`}
            >
              {message.type === "error" ? (
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              ) : (
                <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
              )}
              <p className="text-sm">{message.text}</p>
            </div>
          )}

          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.08] flex items-center justify-center">
                <Wifi className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-xl font-semibold font-nova-cut">Webhook Status</h2>
                <p className="text-sm text-white/40">Current connection status to Telegram</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-white/[0.03] rounded-xl border border-white/[0.06]">
                <span className="text-white/60">Status</span>
                {loading ? (
                  <span className="text-sm text-white/40">Loading...</span>
                ) : isConnected ? (
                  <span className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/20 text-emerald-400 rounded-full text-sm font-medium">
                    <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
                    Connected
                  </span>
                ) : (
                  <span className="flex items-center gap-2 px-3 py-1.5 bg-white/[0.06] text-white/50 rounded-full text-sm">
                    <span className="w-2 h-2 bg-white/40 rounded-full"></span>
                    Disconnected
                  </span>
                )}
              </div>

              <div className="p-4 bg-white/[0.03] rounded-xl border border-white/[0.06]">
                <span className="text-white/60 text-sm">Webhook URL</span>
                <div className="mt-2 p-3 bg-white/[0.03] rounded-lg border border-white/[0.06] overflow-x-auto">
                  <code className="text-sm text-white/80 break-all font-mono">
                    {webhookInfo?.url || "Not configured"}
                  </code>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-white/[0.03] rounded-xl border border-white/[0.06]">
                <span className="text-white/60">Pending Updates</span>
                <span className="text-3xl font-bold text-white">{webhookInfo?.pending_update_count ?? 0}</span>
              </div>
            </div>
          </div>

          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.1] rounded-2xl p-6 sm:p-8 space-y-4">
            <h3 className="text-lg font-semibold font-nova-cut">Your Webhook URL</h3>

            <div className="space-y-2">
              <label className="text-sm text-white/50">Enter your deployed URL:</label>
              <input
                type="text"
                value={deployedUrl}
                onChange={(e) => setDeployedUrl(e.target.value)}
                placeholder="https://your-app.vercel.app"
                className="w-full px-4 py-3 bg-white/[0.05] border border-white/[0.1] rounded-xl text-white placeholder:text-white/40 focus:outline-none focus:border-white/[0.3] transition-colors"
              />
            </div>

            <div className="p-3 bg-white/[0.03] rounded-lg border border-white/[0.06] overflow-x-auto">
              <code className="text-sm text-white/80 break-all font-mono">{generatedWebhookUrl}</code>
            </div>

            <p className="text-xs text-white/40">
              This URL will be registered with Telegram when you click "Update Webhook"
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={updateWebhook}
              disabled={actionLoading !== null}
              className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-white text-black font-medium rounded-xl hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Wifi className="w-5 h-5" />
              {actionLoading === "update" ? "Updating..." : "Update Webhook"}
            </button>

            <button
              onClick={fetchWebhookStatus}
              disabled={loading || actionLoading !== null}
              className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-white/[0.05] border border-white/[0.1] text-white font-medium rounded-xl hover:bg-white/[0.1] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
              Refresh Status
            </button>

            <button
              onClick={disconnectWebhook}
              disabled={actionLoading !== null || !isConnected}
              className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-red-500/10 border border-red-500/20 text-red-400 font-medium rounded-xl hover:bg-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <WifiOff className="w-5 h-5" />
              {actionLoading === "disconnect" ? "Disconnecting..." : "Disconnect Webhook"}
            </button>
          </div>

          {webhookInfo?.last_error_message && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 space-y-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-400" />
                <h3 className="text-lg font-semibold text-red-400">Last Error</h3>
              </div>
              <p className="text-sm text-red-300">{webhookInfo.last_error_message}</p>
              {webhookInfo.last_error_date && (
                <p className="text-xs text-red-400/60">
                  {new Date(webhookInfo.last_error_date * 1000).toLocaleString()}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <footer className="px-4 sm:px-6 py-10 sm:py-12 border-t border-white/[0.05] relative z-10">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs sm:text-sm text-white/20 text-center">© 2025 Scream eShop™</p>
        </div>
      </footer>
    </main>
  )
}
