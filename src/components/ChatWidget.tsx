import { useEffect, useRef, useState } from "react";
import { MessageSquare, X, Paperclip, Send } from "../icons";

type Message = {
  id: string;
  role: "ai" | "user";
  text?: string;
  imageUrl?: string; // for uploaded images
};

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: "1", role: "ai", text: "Hi! How can I help you today?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const API_BASE = (import.meta as any)?.env?.VITE_API_BASE_URL || "http://localhost:8080";

  // Close chat with ESC
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const send = async () => {
    if (!input.trim()) return;

    // Add user message immediately
    const userMessage: Message = {
      id: String(Date.now()),
      role: "user",
      text: input.trim(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      // Build payload for backend
      const payload = {
        message: userMessage.text,
        // Normalize roles for common backends (e.g., OpenAI expects 'assistant')
        history: [...messages, userMessage].map((msg) => ({
          role: msg.role === "ai" ? "assistant" : "user",
          content: msg.text,
        })),
      };

      const res = await fetch(`${API_BASE}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error("API request failed");
      }

      const data = await res.json();

      // Try multiple common shapes
      const aiText =
        data?.response ??
        data?.reply ??
        data?.message ??
        data?.answer ??
        (Array.isArray(data?.choices)
          ? data.choices[0]?.message?.content ?? data.choices[0]?.text
          : undefined) ??
        (typeof data === "string" ? data : undefined);

      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: "ai",
          text: aiText || "Sorry, I didn’t understand that response.",
        },
      ]);
    } catch (err) {
      console.error("Chat API error:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: "ai",
          text: "⚠️ Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onClickAttach = () => {
    if (uploading) return;
    fileInputRef.current?.click();
  };

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessages((prev) => [
        ...prev,
        { id: String(Date.now()), role: "ai", text: "Please select an image file." },
      ]);
      return;
    }

    try {
      setUploading(true);

      // Optimistic local preview
      const localUrl = URL.createObjectURL(file);
      const tempId = String(Date.now());
      setMessages((prev) => [
        ...prev,
        { id: tempId, role: "user", imageUrl: localUrl },
      ]);

      const form = new FormData();
      form.append("file", file);

      const res = await fetch(`${API_BASE}/api/uploads/image`, {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        throw new Error(`Upload failed (${res.status})`);
      }

      const data = await res.json().catch(() => ({}));
      const remoteUrl: string | undefined = data.url || data.location || data.path;

      if (remoteUrl) {
        // Replace the local preview with remote URL
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, imageUrl: remoteUrl } : m))
        );
      }

      // Optional: notify AI backend that an image was uploaded
      setMessages((prev) => [
        ...prev,
        { id: String(Date.now() + 1), role: "ai", text: "✅ Image uploaded." },
      ]);
    } catch (err: any) {
      console.error("Image upload error:", err);
      setMessages((prev) => [
        ...prev,
        { id: String(Date.now() + 2), role: "ai", text: "⚠️ Image upload failed." },
      ]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = ""; // reset
    }
  };

  return (
    <>
      {/* Floating help button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-8 right-8 z-50 bg-[rgb(var(--primary))] shadow-premium-glow rounded-full p-4 inline-flex items-center justify-center text-white hover:bg-[rgb(var(--primary))]/90 transition-all transform hover:scale-105"
      >
        <MessageSquare size={24} weight="duotone" />
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-end">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div
            ref={panelRef}
            className="relative w-full sm:w-[480px] md:w-[560px] lg:w-[640px] h-[76vh] sm:h-[72vh] md:h-[80vh] bg-[rgb(var(--bg))] border border-[rgb(var(--border))]/30 rounded-premium shadow-premium-lg overflow-hidden animate-fade-in"
          >
            {/* Header */}
            <div className="h-16 bg-gradient-to-r from-[rgb(var(--primary))] to-[rgb(var(--primary))]/80 text-white flex items-center justify-between px-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center">
                  <MessageSquare size={18} weight="duotone" />
                </div>
                <div>
                  <div className="font-heading font-bold">AI Assistant</div>
                  <div className="text-xs text-white/70">Premium Support</div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4 overflow-auto h-[calc(100%-132px)] custom-scrollbar">
              <div className="flex items-center justify-center py-2">
                <span className="text-xs text-[rgb(var(--muted))] bg-[rgb(var(--surface))]/50 px-3 py-1 rounded-full">
                  Today • Less than a minute ago
                </span>
              </div>
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[92%] px-4 py-3 rounded-premium text-sm shadow-premium-sm ${
                      m.role === "ai"
                        ? "bg-[rgb(var(--surface))]/80 border border-[rgb(var(--border))]/20"
                        : "bg-[rgb(var(--primary))]/10 text-[rgb(var(--primary))] border border-[rgb(var(--primary))]/20"
                    }`}
                  >
                    {m.imageUrl ? (
                      <a href={m.imageUrl} target="_blank" rel="noreferrer">
                        <img
                          src={m.imageUrl}
                          alt="uploaded"
                          className="max-h-64 rounded-md object-contain"
                          loading="lazy"
                        />
                      </a>
                    ) : (
                      m.text
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] px-4 py-3 rounded-premium text-sm shadow-premium-sm bg-[rgb(var(--surface))]/80 border border-[rgb(var(--border))]/20">
                    Typing...
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="px-6 py-4 border-t border-[rgb(var(--border))]/20 bg-[rgb(var(--surface))]/50">
              <div className="flex items-center gap-3 bg-[rgb(var(--bg))] border border-[rgb(var(--border))]/40 rounded-premium px-4 py-2 ring-0 outline-none focus-within:ring-0 focus-within:outline-none focus-within:shadow-none overflow-hidden">
                <button
                  onClick={onClickAttach}
                  className="text-[rgb(var(--muted))] hover:text-[rgb(var(--primary))] transition-colors disabled:opacity-50"
                  disabled={uploading}
                >
                  <Paperclip size={18} weight="bold" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={onPickFile}
                />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Ask a detailed question..."
                  className="flex-1 bg-transparent text-sm py-2 placeholder:text-[rgb(var(--muted))] border-0 !border-0 border-transparent outline-none outline-0 outline-offset-0 appearance-none ring-0 !ring-0 ring-transparent !ring-transparent ring-offset-0 shadow-none focus:!border-0 focus:border-transparent focus:!outline-none focus:outline-0 focus:outline-offset-0 focus:!ring-0 focus:!ring-transparent focus:ring-offset-0 focus:shadow-none focus-visible:!outline-none focus-visible:outline-0 focus-visible:outline-offset-0 focus-visible:!ring-0 focus-visible:!ring-transparent active:!border-0 rounded-none [box-shadow:none] focus:[box-shadow:none]"
                />
                <button
                  onClick={send}
                  className="w-8 h-8 rounded-full bg-[rgb(var(--primary))] text-white flex items-center justify-center hover:bg-[rgb(var(--primary))]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!input.trim() || loading}
                >
                  <Send size={16} weight="bold" />
                </button>
              </div>
              <div className="text-center text-xs text-[rgb(var(--muted))] mt-3 flex items-center justify-center gap-1">
                <span className="w-1.5 h-1.5 bg-[rgb(var(--success))] rounded-full animate-pulse"></span>
                {uploading ? "Uploading image…" : "Powered by Premium AI Assistant"}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
