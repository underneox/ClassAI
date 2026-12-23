"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Message = {
  id: string;
  role: "user" | "model";
  text: string;
};

type SavedChat = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

const STORAGE_KEY = "gemai-chats-v1";

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getTitle(messages: Message[]) {
  const first = messages.find((m) => m.role === "user")?.text ?? "New chat";
  return first.length > 30 ? `${first.slice(0, 30)}…` : first;
}

export default function Home() {
  const [chats, setChats] = useState<SavedChat[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [ready, setReady] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeChat = chats.find((chat) => chat.id === activeId);
  const messages = activeChat?.messages ?? [];

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SavedChat[];
        if (Array.isArray(parsed) && parsed.length) {
          setChats(parsed);
          setActiveId(parsed[0].id);
        } else {
          createInitialChat();
        }
      } else {
        createInitialChat();
      }
    } catch {
      createInitialChat();
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  }, [chats, ready]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function createInitialChat() {
    const chat: SavedChat = {
      id: makeId(),
      title: "New chat",
      messages: [],
      updatedAt: Date.now()
    };
    setChats([chat]);
    setActiveId(chat.id);
  }

  function newChat() {
    const chat: SavedChat = {
      id: makeId(),
      title: "New chat",
      messages: [],
      updatedAt: Date.now()
    };
    setChats((current) => [chat, ...current]);
    setActiveId(chat.id);
    setInput("");
    setMobileSidebar(false);
  }

  function updateMessages(chatId: string, nextMessages: Message[]) {
    setChats((current) =>
      current.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              messages: nextMessages,
              title: getTitle(nextMessages),
              updatedAt: Date.now()
            }
          : chat
      )
    );
  }

  async function sendMessage(event?: FormEvent, suggested?: string) {
    event?.preventDefault();
    const text = (suggested ?? input).trim();
    if (!text || loading) return;

    let chatId = activeId;
    let currentMessages = messages;

    if (!chatId || !activeChat) {
      const fresh: SavedChat = {
        id: makeId(),
        title: getTitle([{ id: makeId(), role: "user", text }]),
        messages: [],
        updatedAt: Date.now()
      };
      chatId = fresh.id;
      currentMessages = [];
      setChats((current) => [fresh, ...current]);
      setActiveId(fresh.id);
    }

    const userMessage: Message = { id: makeId(), role: "user", text };
    const nextMessages = [...currentMessages, userMessage];
    updateMessages(chatId, nextMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, text: messageText }) => ({
            role,
            text: messageText
          }))
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");

      const assistantMessage: Message = {
        id: makeId(),
        role: "model",
        text: data.answer
      };
      updateMessages(chatId, [...nextMessages, assistantMessage]);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Nešto nije uspelo. Pokušaj ponovo.";
      updateMessages(chatId, [
        ...nextMessages,
        { id: makeId(), role: "model", text: `⚠️ ${errorMessage}` }
      ]);
    } finally {
      setLoading(false);
      textareaRef.current?.focus();
    }
  }

  function deleteChat(id: string) {
    const remaining = chats.filter((chat) => chat.id !== id);
    setChats(remaining);
    if (activeId === id) {
      if (remaining.length) setActiveId(remaining[0].id);
      else {
        const fresh: SavedChat = {
          id: makeId(),
          title: "New chat",
          messages: [],
          updatedAt: Date.now()
        };
        setChats([fresh]);
        setActiveId(fresh.id);
      }
    }
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileSidebar ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">G</div>
          <span>Gem<span className="brand-accent">AI</span></span>
          <button className="icon-button close-sidebar" onClick={() => setMobileSidebar(false)} aria-label="Close menu">×</button>
        </div>

        <button className="new-chat-button" onClick={newChat}>
          <span className="plus-icon">＋</span> New chat
        </button>

        <div className="sidebar-label">YOUR CHATS</div>
        <div className="chat-list">
          {chats.map((chat) => (
            <div className={`chat-row ${chat.id === activeId ? "active" : ""}`} key={chat.id}>
              <button className="chat-select" onClick={() => { setActiveId(chat.id); setMobileSidebar(false); }}>
                <span className="chat-symbol">◌</span>
                <span className="chat-title">{chat.title}</span>
              </button>
              <button className="delete-chat" onClick={() => deleteChat(chat.id)} aria-label="Delete chat" title="Delete chat">×</button>
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="profile-avatar">N</div>
          <div className="profile-copy">
            <strong>GemAI</strong>
            <span>Personal AI assistant</span>
          </div>
          <span className="status-dot" title="Ready" />
        </div>
      </aside>

      {mobileSidebar && <button className="sidebar-scrim" onClick={() => setMobileSidebar(false)} aria-label="Close menu" />}

      <section className="main-panel">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileSidebar(true)} aria-label="Open menu">☰</button>
          <div className="topbar-title"><span className="online-dot" /> GemAI <span className="model-tag">Gemini</span></div>
          <button className="top-new-chat" onClick={newChat}>＋ <span>New chat</span></button>
        </header>

        <div className="conversation">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-orb"><span>G</span></div>
              <div className="eyebrow">YOUR AI ASSISTANT</div>
              <h1>What can I help<br /><span>you with today?</span></h1>
              <p>Ask anything. Explore ideas, learn something new, or get things done.</p>
              <div className="suggestions">
                {[
                  ["✦", "Explain a difficult topic", "Explain how artificial intelligence works in simple words."],
                  ["⌘", "Help me write something", "Help me write a clear and interesting introduction."],
                  ["⌁", "Give me creative ideas", "Give me five original ideas for a creative project."]
                ].map(([icon, title, prompt]) => (
                  <button className="suggestion-card" key={title} onClick={() => sendMessage(undefined, prompt)}>
                    <span className="suggestion-icon">{icon}</span>
                    <span>{title}</span>
                    <span className="suggestion-arrow">↗</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message) => (
                <article className={`message ${message.role}`} key={message.id}>
                  <div className={`message-avatar ${message.role === "model" ? "gem-avatar" : ""}`}>
                    {message.role === "model" ? "G" : "N"}
                  </div>
                  <div className="message-content">
                    <div className="message-name">{message.role === "model" ? "GemAI" : "You"}</div>
                    <div className="message-text">{message.text}</div>
                  </div>
                </article>
              ))}
              {loading && (
                <article className="message model">
                  <div className="message-avatar gem-avatar">G</div>
                  <div className="message-content">
                    <div className="message-name">GemAI</div>
                    <div className="typing"><i /><i /><i /></div>
                  </div>
                </article>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="composer-area">
          <form className="composer" onSubmit={(event) => sendMessage(event)}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Message GemAI..."
              rows={1}
              aria-label="Message GemAI"
            />
            <div className="composer-footer">
              <span className="composer-hint">↵ Send · Shift + ↵ New line</span>
              <button className="send-button" type="submit" disabled={!input.trim() || loading} aria-label="Send message">
                {loading ? <span className="send-spinner" /> : "↑"}
              </button>
            </div>
          </form>
          <p className="disclaimer">GemAI can make mistakes. Check important information.</p>
        </div>
      </section>
    </main>
  );
}
