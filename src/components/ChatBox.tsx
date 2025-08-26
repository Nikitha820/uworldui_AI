import React, { useState } from "react";
import axios from "axios";

interface Message {
  role: "user" | "ai";
  content: string;
}

const ChatBox = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");

  const sendMessage = async () => {
    if (!input.trim()) return;

    const newMessage: Message = { role: "user", content: input };
    setMessages([...messages, newMessage]);

    try {
      const response = await axios.post("http://localhost:8080/api/ai/chat", {
        message: input,
        history: messages,
      });

      const aiMessage: Message = { role: "ai", content: response.data.reply };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error("Error calling API:", error);
    }

    setInput("");
  };

  return (
    <div className="chat-box border rounded p-4 max-w-md mx-auto">
      <div className="messages h-80 overflow-y-auto space-y-2">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`p-2 rounded ${
              msg.role === "user"
                ? "bg-blue-500 text-white text-right"
                : "bg-gray-200 text-black text-left"
            }`}
          >
            {msg.content}
          </div>
        ))}
      </div>

      <div className="input-box mt-4 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask something..."
          className="flex-1 border rounded px-2 py-1"
        />
        <button
          onClick={sendMessage}
          className="bg-blue-600 text-white px-4 py-1 rounded"
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatBox;
