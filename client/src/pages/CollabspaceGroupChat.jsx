import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// --- Bubble context menu ---------------------------------------------------
// Renders a small popover near the bubble. Triggered by long-press (touch) or
// right-click / hover-reveal (desktop). Closes on tap-outside or Escape.
function BubbleMenu({ message, mayEdit, mayDelete, actionId, onEdit, onDelete, children }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const longPressTimer = useRef(null);
  const touchMovedRef = useRef(false);

  const openMenu = useCallback((x, y, { rightEdge = false } = {}) => {
    const menuHeight = 10 + 36 * (1 + Number(mayEdit) + Number(mayDelete));
    const menuWidth = 144;
    const gap = 6;
    const left = rightEdge ? x - menuWidth : x;
    const top = y + menuHeight + gap <= window.innerHeight
      ? y + gap
      : Math.max(8, y - menuHeight - gap);
    setPos({
      x: Math.max(8, Math.min(left, window.innerWidth - menuWidth - 8)),
      y: Math.max(8, Math.min(top, window.innerHeight - menuHeight - 8)),
    });
    setOpen(true);
  }, [mayDelete, mayEdit]);

  const closeMenu = useCallback(() => setOpen(false), []);

  // Escape key
  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => { if (e.key === "Escape") closeMenu(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, closeMenu]);

  // Click-outside
  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => {
      if (
        menuRef.current?.contains(e.target) ||
        triggerRef.current?.contains(e.target)
      ) {
        return;
      }
      closeMenu();
    };
    // slight delay so the opening event doesn't immediately close
    const id = window.setTimeout(() => document.addEventListener("pointerdown", handler), 10);
    return () => { window.clearTimeout(id); document.removeEventListener("pointerdown", handler); };
  }, [open, closeMenu]);

  // Touch: long-press
  const handleTouchStart = (e) => {
    touchMovedRef.current = false;
    const touch = e.touches[0];
    longPressTimer.current = window.setTimeout(() => {
      if (!touchMovedRef.current) openMenu(touch.clientX, touch.clientY);
    }, 400);
  };
  const handleTouchMove = () => { touchMovedRef.current = true; window.clearTimeout(longPressTimer.current); };
  const handleTouchEnd = () => window.clearTimeout(longPressTimer.current);

  // Desktop: right-click
  const handleContextMenu = (e) => { e.preventDefault(); openMenu(e.clientX, e.clientY); };
  const handleMenuButtonClick = (event) => {
    if (open) {
      closeMenu();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    openMenu(rect.right, rect.bottom, { rightEdge: true });
  };

  return (
    <div
      className={`group relative ${open ? "brightness-75" : ""} transition-[filter]`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onContextMenu={handleContextMenu}
    >
      {children}
      {message.id && (
        <button
          ref={triggerRef}
          className="absolute right-2 top-1 z-10 grid size-6 place-items-center rounded-md bg-transparent text-muted transition-colors hover:bg-black/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          type="button"
          aria-label="More message actions"
          aria-haspopup="true"
          aria-expanded={open}
          onClick={handleMenuButtonClick}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </button>
      )}
      {open && createPortal(
        <div
          ref={menuRef}
          className="fixed z-[110] w-36 rounded-xl border border-[#303a3e] bg-[#171f23] p-1 shadow-[0_14px_32px_rgb(0_0_0_/_40%)]"
          style={{ top: pos.y, left: pos.x }}
          role="menu"
          aria-label="Message actions"
        >
          <button
            className="min-h-9 w-full rounded-lg bg-transparent px-3 text-left text-sm font-semibold text-ink hover:bg-[#222d31]"
            type="button"
            role="menuitem"
            onClick={() => { closeMenu(); navigator.clipboard?.writeText(message.content).catch(() => {}); }}
          >
            Copy
          </button>
          {mayEdit && (
            <button
              className="min-h-9 w-full rounded-lg bg-transparent px-3 text-left text-sm font-semibold text-ink hover:bg-[#222d31] disabled:opacity-50"
              type="button"
              role="menuitem"
              disabled={Boolean(actionId)}
              onClick={() => { closeMenu(); onEdit(); }}
            >
              Edit
            </button>
          )}
          {mayDelete && (
            <button
              className="min-h-9 w-full rounded-lg bg-transparent px-3 text-left text-sm font-semibold text-[#ff9ba3] hover:bg-[#222d31] disabled:opacity-50"
              type="button"
              role="menuitem"
              disabled={Boolean(actionId)}
              onClick={() => { closeMenu(); onDelete(); }}
            >
              {actionId === message.id ? "Deleting…" : "Delete"}
            </button>
          )}
        </div>,
        document.body,
      )}
    </div>
  );
}
import { ConfirmDialog } from "../components/ui.jsx";

function formatTime(value) {
  return new Date(value).toLocaleString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatMessageDate(value) {
  const date = new Date(value);
  const options = { month: "long", day: "numeric" };
  if (date.getFullYear() !== new Date().getFullYear()) options.year = "numeric";
  return date.toLocaleDateString([], options);
}

function getSenderColor(senderId) {
  const colors = [
    "#7dd3fc",
    "#f9a8d4",
    "#fcd34d",
    "#c4b5fd",
    "#86efac",
    "#fdba74",
    "#67e8f9",
    "#fda4af",
  ];
  const key = String(senderId ?? "member");
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  }
  return colors[hash % colors.length];
}

function renderMessage(content) {
  return content.split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
    if (!/^https?:\/\//i.test(part)) return part;
    try {
      const url = new URL(part);
      if (!["http:", "https:"].includes(url.protocol)) return part;
      return (
        <a
          className="break-all text-accent-light underline"
          href={url.href}
          key={`${url.href}-${index}`}
          rel="noreferrer noopener"
          target="_blank"
        >
          {part}
        </a>
      );
    } catch {
      return part;
    }
  });
}

function mergeMessages(current, incoming) {
  const byId = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((message) => byId.set(message.id, message));
  return [...byId.values()].sort(
    (first, second) => new Date(first.createdAt) - new Date(second.createdAt),
  );
}

function makeClientMessageId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}_${Math.random().toString(36).slice(2)}`
  );
}

export default function CollabspaceGroupChat({
  collabspaceId,
  userId,
  onUnreadCountChange,
}) {
  const [messages, setMessages] = useState([]);
  const [pendingMessages, setPendingMessages] = useState([]);
  const [conversationId, setConversationId] = useState("");
  const [messagesHaveMore, setMessagesHaveMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [canWrite, setCanWrite] = useState(false);
  const [canDeleteForOthers, setCanDeleteForOthers] = useState(false);
  const [draft, setDraft] = useState("");
  const [editingMessageId, setEditingMessageId] = useState("");
  const [editingDraft, setEditingDraft] = useState("");
  const [actionId, setActionId] = useState("");
  const [socketStatus, setSocketStatus] = useState("connecting");
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const closeConfirmation = useCallback(() => setConfirmation(null), []);
  const socketRef = useRef(null);
  const conversationIdRef = useRef("");
  const messagesRef = useRef([]);
  const pendingRef = useRef([]);
  const historyRequest = useRef(0);
  const unreadCountRef = useRef(0);
  const reconciledMessageIds = useRef(new Set());
  const scrollRef = useRef(null);
  const preserveScrollRef = useRef(null);
  const shouldStickToBottom = useRef(true);

  messagesRef.current = messages;
  pendingRef.current = pendingMessages;

  const setConversation = useCallback((value) => {
    conversationIdRef.current = value;
    setConversationId(value);
  }, []);

  const updateUnreadCount = useCallback(
    (count) => {
      unreadCountRef.current = count;
      onUnreadCountChange?.(count);
    },
    [onUnreadCountChange],
  );

  const markReadThrough = useCallback(
    async (throughMessageId) => {
      if (!throughMessageId) return;
      try {
        const response = await fetch(
          `/api/collabspaces/${encodeURIComponent(collabspaceId)}/read`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ throughMessageId }),
          },
        );
        const result = await response.json();
        if (!response.ok) return;
        updateUnreadCount(result.unreadCount ?? 0);
      } catch {
        // The next history refresh will retry updating the read marker.
      }
    },
    [collabspaceId, updateUnreadCount],
  );

  const loadHistory = useCallback(
    async ({ older = false } = {}) => {
      const requestId = ++historyRequest.current;
      const before = older ? messagesRef.current[0]?.id : "";
      const query = before ? `?before=${encodeURIComponent(before)}` : "";
      const response = await fetch(
        `/api/collabspaces/${encodeURIComponent(collabspaceId)}/messages${query}`,
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(
          result.error?.message ?? "Could not load group chat messages.",
        );
      }
      if (requestId !== historyRequest.current) return result;

      setConversation(result.conversationId ?? "");
      setCanWrite(Boolean(result.canWrite));
      setCanDeleteForOthers(Boolean(result.canDeleteForOthers));
      setMessages((current) =>
        older
          ? mergeMessages(result.messages ?? [], current)
          : mergeMessages(current, result.messages ?? []),
      );
      setMessagesHaveMore(Boolean(result.hasMore));
      updateUnreadCount(result.unreadCount ?? 0);
      return result;
    },
    [collabspaceId, setConversation, updateUnreadCount],
  );

  useEffect(() => {
    let active = true;
    loadHistory()
      .then(async (result) => {
        if (!active) return;
        const latestMessageId = result.messages?.at(-1)?.id;
        if (document.visibilityState === "visible")
          await markReadThrough(latestMessageId);
      })
      .catch((loadError) => {
        if (active)
          setError(loadError.message || "Could not load group chat messages.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
      historyRequest.current += 1;
    };
  }, [loadHistory, markReadThrough]);

  useEffect(() => {
    if (!conversationId) return undefined;
    let disposed = false;
    let retryTimer;
    let retryDelay = 500;
    let socket;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(
        `${protocol}//${window.location.host}/api/chat/socket`,
      );
      socketRef.current = socket;

      socket.addEventListener("open", async () => {
        retryDelay = 500;
        setSocketStatus("connected");
        setError("");
        try {
          const result = await loadHistory();
          if (disposed) return;
          const confirmedClientIds = new Set(
            (result.messages ?? [])
              .map((message) => message.clientMessageId)
              .filter(Boolean),
          );
          setPendingMessages((current) =>
            current.filter(
              (pending) => !confirmedClientIds.has(pending.clientMessageId),
            ),
          );
          for (const pending of pendingRef.current) {
            if (
              !confirmedClientIds.has(pending.clientMessageId) &&
              socket.readyState === WebSocket.OPEN
            ) {
              socket.send(JSON.stringify({ type: "message.send", ...pending }));
            }
          }
          const latestMessageId = result.messages?.at(-1)?.id;
          if (document.visibilityState === "visible")
            await markReadThrough(latestMessageId);
        } catch (loadError) {
          if (!disposed)
            setError(
              loadError.message || "Could not refresh group chat history.",
            );
        }
      });

      socket.addEventListener("message", (event) => {
        let payload;
        try {
          payload = JSON.parse(event.data);
        } catch {
          return;
        }
        if (
          payload.type === "group.message.created" ||
          payload.type === "group.message.ack"
        ) {
          if (payload.message?.conversationId !== conversationIdRef.current)
            return;
          setMessages((current) =>
            current.some((message) => message.id === payload.message.id)
              ? current
              : mergeMessages(current, [payload.message]),
          );
          if (payload.type === "group.message.ack") {
            setError("");
            setPendingMessages((current) =>
              current.filter(
                (pending) =>
                  pending.clientMessageId !== payload.clientMessageId,
              ),
            );
          } else if (
            payload.message.senderId === userId &&
            payload.message.clientMessageId
          ) {
            setPendingMessages((current) =>
              current.filter(
                (pending) =>
                  pending.clientMessageId !== payload.message.clientMessageId,
              ),
            );
          }
          if (payload.message.senderId !== userId) {
            if (document.visibilityState === "visible") {
              markReadThrough(payload.message.id);
            } else {
              updateUnreadCount(unreadCountRef.current + 1);
            }
          }
        } else if (payload.type === "group.message.updated") {
          if (payload.message?.conversationId !== conversationIdRef.current)
            return;
          setMessages((current) =>
            current.map((message) =>
              message.id === payload.message.id ? payload.message : message,
            ),
          );
        } else if (payload.type === "group.message.deleted") {
          if (payload.conversationId !== conversationIdRef.current) return;
          setMessages((current) =>
            current.filter((message) => message.id !== payload.messageId),
          );
        } else if (payload.type === "error" && payload.clientMessageId) {
          setError(payload.message ?? "The group message could not be sent.");
          if (payload.code === "CONVERSATION_NOT_FOUND") setCanWrite(false);
          const failed = pendingRef.current.find(
            (message) => message.clientMessageId === payload.clientMessageId,
          );
          if (
            ["MESSAGE_SEND_FAILED", "MESSAGE_RETRY"].includes(payload.code) &&
            failed
          ) {
            if (!reconciledMessageIds.current.has(failed.clientMessageId)) {
              reconciledMessageIds.current.add(failed.clientMessageId);
              window.setTimeout(async () => {
                if (disposed) return;
                try {
                  const result = await loadHistory();
                  const persisted = result.messages?.some(
                    (message) =>
                      message.clientMessageId === failed.clientMessageId,
                  );
                  if (persisted) {
                    setPendingMessages((current) =>
                      current.filter(
                        (message) =>
                          message.clientMessageId !== failed.clientMessageId,
                      ),
                    );
                  } else if (socketRef.current?.readyState === WebSocket.OPEN) {
                    socketRef.current.send(
                      JSON.stringify({ type: "message.send", ...failed }),
                    );
                  }
                } catch {
                  // Keep the message pending so reconnect can safely retry its ID.
                }
              }, 250);
            }
            return;
          }
          if (failed) setDraft((current) => current || failed.content);
          setPendingMessages((current) =>
            current.filter(
              (message) => message.clientMessageId !== payload.clientMessageId,
            ),
          );
        }
      });

      socket.addEventListener("close", (event) => {
        if (socketRef.current === socket) socketRef.current = null;
        if (disposed) return;
        if (event.code === 4401) {
          setSocketStatus("offline");
          setError("Your session expired. Sign in again to send messages.");
          return;
        }
        setSocketStatus("reconnecting");
        retryTimer = window.setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 10000);
      });
      socket.addEventListener("error", () =>
        setError("Group chat connection interrupted. Reconnecting..."),
      );
    };

    connect();
    return () => {
      disposed = true;
      window.clearTimeout(retryTimer);
      socket?.close();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [conversationId, loadHistory, markReadThrough, updateUnreadCount, userId]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    if (preserveScrollRef.current) {
      const previous = preserveScrollRef.current;
      container.scrollTop =
        previous.top + container.scrollHeight - previous.height;
      preserveScrollRef.current = null;
    } else if (shouldStickToBottom.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, pendingMessages]);

  async function loadOlderMessages() {
    if (!messagesHaveMore || isLoadingOlder || !messages.length) return;
    const container = scrollRef.current;
    if (container) {
      preserveScrollRef.current = {
        height: container.scrollHeight,
        top: container.scrollTop,
      };
    }
    setIsLoadingOlder(true);
    setError("");
    try {
      await loadHistory({ older: true });
    } catch (loadError) {
      preserveScrollRef.current = null;
      setError(loadError.message || "Could not load older messages.");
    } finally {
      setIsLoadingOlder(false);
    }
  }

  async function retryHistory() {
    setError("");
    try {
      const result = await loadHistory();
      if (document.visibilityState === "visible") {
        await markReadThrough(result.messages?.at(-1)?.id);
      }
    } catch (loadError) {
      setError(loadError.message || "Could not load group chat messages.");
    }
  }

  function sendMessage(event) {
    event.preventDefault();
    const content = draft.trim();
    const socket = socketRef.current;
    if (!content || !canWrite) return;
    if (socket?.readyState !== WebSocket.OPEN || !conversationId) {
      setError(
        "Group chat is reconnecting. Your draft is still here; try again when connected.",
      );
      return;
    }

    const pending = {
      conversationId,
      clientMessageId: makeClientMessageId(),
      content,
      createdAt: new Date().toISOString(),
    };
    setError("");
    try {
      socket.send(JSON.stringify({ type: "message.send", ...pending }));
      shouldStickToBottom.current = true;
      setPendingMessages((current) => [...current, pending]);
      setDraft("");
    } catch {
      setPendingMessages((current) =>
        current.filter(
          (message) => message.clientMessageId !== pending.clientMessageId,
        ),
      );
      setError(
        "Could not send the message. Your draft is still here; try again.",
      );
    }
  }

  async function editMessage(message) {
    const content = editingDraft.trim();
    if (!content || content.length > 5000 || actionId) return;
    setActionId(message.id);
    setError("");
    try {
      const response = await fetch(
        `/api/collabspaces/${encodeURIComponent(collabspaceId)}/messages/${encodeURIComponent(message.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error?.message ?? "Could not edit the message.");
      setMessages((current) =>
        current.map((item) => (item.id === message.id ? result.message : item)),
      );
      setEditingMessageId("");
      setEditingDraft("");
    } catch (editError) {
      setError(editError.message || "Could not edit the message.");
    } finally {
      setActionId("");
    }
  }

  async function deleteMessage(message) {
    if (actionId) return;
    setActionId(message.id);
    setError("");
    try {
      const response = await fetch(
        `/api/collabspaces/${encodeURIComponent(collabspaceId)}/messages/${encodeURIComponent(message.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const result = await response.json();
        throw new Error(
          result.error?.message ?? "Could not delete the message.",
        );
      }
      setMessages((current) =>
        current.filter((item) => item.id !== message.id),
      );
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete the message.");
    } finally {
      setActionId("");
    }
  }

  function requestDeleteMessage(message) {
    if (actionId) return;
    setConfirmation({
      title: "Delete group message?",
      description:
        "This message will be removed from the Collabspace conversation.",
      confirmLabel: "Delete message",
      onConfirm: () => deleteMessage(message),
    });
  }

  const visibleMessages = [
    ...messages,
    ...pendingMessages.filter(
      (message) => message.conversationId === conversationId,
    ),
  ];

  return (
    <>
      <ConfirmDialog confirmation={confirmation} onClose={closeConfirmation} />
      <section
        className="flex min-h-0 flex-1 flex-col items-center overflow-hidden bg-transparent [--chat-pane-px:1rem] min-[761px]:[--chat-pane-px:1.5rem]"
        aria-label="Collabspace group chat"
      >
        <div
          ref={scrollRef}
          className="[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden min-h-0 w-full max-w-[1100px] flex-1 overflow-y-auto overscroll-contain bg-transparent px-[calc(var(--chat-pane-px)+0.75rem)] pt-5 pb-0"
          onScroll={(event) => {
            const element = event.currentTarget;
            shouldStickToBottom.current =
              element.scrollHeight - element.scrollTop - element.clientHeight <
              80;
          }}
          aria-label="Group messages"
          aria-live="polite"
        >
          <div className="flex w-full flex-col">
            {messagesHaveMore && (
              <button
                className="self-center rounded-lg border border-[#354044] bg-transparent px-3 py-2 text-sm text-muted hover:text-ink"
                type="button"
                disabled={isLoadingOlder}
                onClick={loadOlderMessages}
              >
                {isLoadingOlder
                  ? "Loading older messages..."
                  : "Load older messages"}
              </button>
            )}
            {isLoading ? (
              <p className="m-auto text-sm text-muted" role="status">
                Loading messages...
              </p>
            ) : visibleMessages.length === 0 ? (
              <p className="m-auto max-w-sm text-center text-sm text-muted">
                This is the start of your group conversation. Messages will be
                available here next.
              </p>
            ) : (
              visibleMessages.map((message, index) => {
                const ownMessage = message.senderId === userId;
                const isEditing = editingMessageId === message.id;
                const mayDelete = ownMessage || canDeleteForOthers;
                const showActions = Boolean(message.id) && !isEditing;
                const senderName = message.sender?.name ?? "Member";
                const senderColor = getSenderColor(message.senderId);
                const messageDate = formatMessageDate(message.createdAt);
                const previousMessage = index > 0 ? visibleMessages[index - 1] : null;
                const previousDate = previousMessage
                  ? formatMessageDate(previousMessage.createdAt)
                  : "";
                const showDateDivider = messageDate !== previousDate;
                // 5-minute gap rule for grouping
                const timeDiff = previousMessage
                  ? new Date(message.createdAt) - new Date(previousMessage.createdAt)
                  : Infinity;
                const isFirstInGroup =
                  index === 0 ||
                  showDateDivider ||
                  visibleMessages[index - 1].senderId !== message.senderId ||
                  timeDiff > 5 * 60 * 1000;
                const nextMessage = visibleMessages[index + 1];
                const nextMessageDate = nextMessage
                  ? formatMessageDate(nextMessage.createdAt)
                  : "";
                const nextTimeDiff = nextMessage
                  ? new Date(nextMessage.createdAt) - new Date(message.createdAt)
                  : Infinity;
                const isLastInGroup =
                  index === visibleMessages.length - 1 ||
                  nextMessageDate !== messageDate ||
                  nextMessage.senderId !== message.senderId ||
                  nextTimeDiff > 5 * 60 * 1000;
                return (
                  <Fragment key={message.id ?? message.clientMessageId}>
                    {showDateDivider && (
                      <div
                        className="my-2 flex w-full justify-center"
                        role="separator"
                        aria-label={messageDate}
                      >
                        <span className="rounded-full border border-[#29332f] bg-surface px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                          {messageDate}
                        </span>
                      </div>
                    )}
                    <div
                      className={`flex ${isEditing ? "w-full max-w-[600px]" : "max-w-[70%]"} ${ownMessage ? "flex-col self-end items-end" : "flex-row items-end gap-3 self-start"} ${isFirstInGroup ? "mt-3" : "mt-0.5"}`}
                    >
                      {!ownMessage && (
                        isFirstInGroup ? (
                          <span
                            className="grid size-11 shrink-0 place-items-center rounded-full border border-[#2b5942] bg-[#11271d] text-sm font-bold text-[#62e29f]"
                            aria-hidden="true"
                          >
                            {(
                              message.sender?.name ??
                              message.sender?.username ??
                              "M"
                            )
                              .trim()
                              .charAt(0)
                              .toUpperCase()}
                          </span>
                        ) : (
                          <span className="size-11 shrink-0" aria-hidden="true" />
                        )
                      )}
                      <div
                        className={`flex min-w-0 flex-col ${ownMessage ? "items-end" : "items-start"}`}
                      >
                        {showActions ? (
                          <BubbleMenu
                            message={message}
                            mayEdit={canWrite && ownMessage}
                            mayDelete={canWrite && mayDelete}
                            actionId={actionId}
                            onEdit={() => { setEditingMessageId(message.id); setEditingDraft(message.content); }}
                            onDelete={() => requestDeleteMessage(message)}
                          >
                            <article
                              className={`relative w-full rounded-2xl ${isEditing ? "" : ownMessage ? "outgoing-message-bubble" : "incoming-message-bubble"} ${isEditing ? "border border-[#354044] bg-composer p-4 text-ink" : `px-4 py-3 pr-10 ${ownMessage ? "bg-sent-message text-ink" : "bg-message text-ink"}`}`}
                            >
                              {!ownMessage && isFirstInGroup && !isEditing && (
                                <p className="mb-1.5 text-xs font-semibold" style={{ color: senderColor }}>
                                  {senderName}
                                </p>
                              )}
                              {isEditing ? (
                                <div className="w-full">
                                  <textarea
                                    className="min-h-20 w-full resize-y rounded-lg border-0 bg-transparent p-0 text-sm leading-6 text-ink outline-none focus-visible:shadow-none"
                                    maxLength={5000}
                                    value={editingDraft}
                                    onChange={(event) =>
                                      setEditingDraft(event.target.value)
                                    }
                                    aria-label="Edit group message"
                                  />
                                  <div className="mt-4 flex justify-end gap-2">
                                    <button
                                      className="min-h-9 rounded-lg border border-[#354044] bg-transparent px-3 text-sm font-medium text-[#aebabb] hover:bg-[#20292d] hover:text-ink focus-visible:outline-2 focus-visible:outline-[#48C97B] disabled:opacity-50"
                                      type="button"
                                      disabled={Boolean(actionId)}
                                      onClick={() => {
                                        setEditingMessageId("");
                                        setEditingDraft("");
                                      }}
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      className="min-h-9 rounded-lg border-0 bg-button px-4 text-sm font-semibold text-[#f4fff7] hover:bg-button-hover focus-visible:outline-2 focus-visible:outline-[#48C97B] disabled:cursor-not-allowed disabled:opacity-50"
                                      type="button"
                                      disabled={
                                        !editingDraft.trim() ||
                                        actionId === message.id
                                      }
                                      onClick={() => editMessage(message)}
                                    >
                                      {actionId === message.id ? "Saving…" : "Save"}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="m-0 whitespace-pre-wrap break-words text-sm">
                                  {renderMessage(message.content)}
                                </p>
                              )}
                              {(isLastInGroup || isEditing) && (
                                <time
                                  className="mt-1 block text-right text-[11px] text-[#91a2a5]"
                                  dateTime={message.createdAt}
                                >
                                  {message.clientMessageId && !message.id
                                    ? socketStatus === "connected"
                                      ? "Sending…"
                                      : "Waiting for connection…"
                                    : `${formatTime(message.createdAt)}${message.editedAt ? " · edited" : ""}`}
                                </time>
                              )}
                            </article>
                          </BubbleMenu>
                        ) : (
                          <article
                            className={`relative w-full rounded-2xl ${isEditing ? "" : ownMessage ? "outgoing-message-bubble" : "incoming-message-bubble"} ${isEditing ? "border border-[#354044] bg-composer p-4 text-ink" : `px-4 py-3 pr-10 ${ownMessage ? "bg-sent-message text-ink" : "bg-message text-ink"}`}`}
                          >
                            {!ownMessage && isFirstInGroup && !isEditing && (
                              <p className="mb-1.5 text-xs font-semibold" style={{ color: senderColor }}>
                                {senderName}
                              </p>
                            )}
                            {isEditing ? (
                              <div className="w-full">
                                <textarea
                                  className="min-h-20 w-full resize-y rounded-lg border-0 bg-transparent p-0 text-sm leading-6 text-ink outline-none focus-visible:shadow-none"
                                  maxLength={5000}
                                  value={editingDraft}
                                  onChange={(event) =>
                                    setEditingDraft(event.target.value)
                                  }
                                  aria-label="Edit group message"
                                />
                                <div className="mt-4 flex justify-end gap-2">
                                  <button
                                    className="min-h-9 rounded-lg border border-[#354044] bg-transparent px-3 text-sm font-medium text-[#aebabb] hover:bg-[#20292d] hover:text-ink focus-visible:outline-2 focus-visible:outline-[#48C97B] disabled:opacity-50"
                                    type="button"
                                    disabled={Boolean(actionId)}
                                    onClick={() => {
                                      setEditingMessageId("");
                                      setEditingDraft("");
                                    }}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    className="min-h-9 rounded-lg border-0 bg-button px-4 text-sm font-semibold text-[#f4fff7] hover:bg-button-hover focus-visible:outline-2 focus-visible:outline-[#48C97B] disabled:cursor-not-allowed disabled:opacity-50"
                                    type="button"
                                    disabled={
                                      !editingDraft.trim() ||
                                      actionId === message.id
                                    }
                                    onClick={() => editMessage(message)}
                                  >
                                    {actionId === message.id ? "Saving…" : "Save"}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className="m-0 whitespace-pre-wrap break-words text-sm">
                                {renderMessage(message.content)}
                              </p>
                            )}
                              {(isLastInGroup || isEditing) && (
                                <time
                                  className="mt-1 block text-right text-[11px] text-[#91a2a5]"
                                  dateTime={message.createdAt}
                                >
                                  {message.clientMessageId && !message.id
                                    ? socketStatus === "connected"
                                      ? "Sending…"
                                      : "Waiting for connection…"
                                    : `${formatTime(message.createdAt)}${message.editedAt ? " · edited" : ""}`}
                                </time>
                              )}
                          </article>
                        )}

                      </div>
                    </div>
                  </Fragment>
                );
              })
            )}
          </div>
        </div>
        <div className="w-full max-w-[1100px] shrink-0 bg-transparent px-[calc(var(--chat-pane-px)+0.75rem)]">
          {error && (
            <div
              className="mb-2 flex flex-wrap items-center justify-between gap-2"
              role="alert"
            >
              <p className="m-0 text-sm text-[#f2bd79]">{error}</p>
              <button
                className="text-sm font-semibold text-accent underline"
                type="button"
                onClick={retryHistory}
              >
                Try again
              </button>
            </div>
          )}
          {!canWrite ? (
            <p className="m-0 text-center text-sm text-muted">
              This group chat is read only.
            </p>
          ) : (
            <div className="py-2">
              <form
                className="flex w-full items-center rounded-xl border border-[#354044] bg-composer pl-4 pr-2 transition-colors focus-within:border-[#48C97B]"
                autoComplete="off"
                onSubmit={sendMessage}
              >
                <label className="sr-only" htmlFor="group-chat-message">
                  Group chat message
                </label>
                <input
                  id="group-chat-message"
                  className="h-12 min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 text-sm text-ink outline-none placeholder:text-[#87979c] focus:border-0 focus-visible:border-0 focus-visible:shadow-none"
                  type="text"
                  autoComplete="off"
                  maxLength={5000}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={"Send a message"}
                />
                <button
                  className="grid size-10 min-h-10 shrink-0 place-items-center rounded-lg border-0 bg-button text-[#f4fff7] enabled:hover:bg-button-hover disabled:cursor-not-allowed disabled:bg-[#1b2529] disabled:text-[#718080] focus-visible:outline-2 focus-visible:outline-[#48C97B]"
                  type="submit"
                  aria-label="Send message"
                  title="Send message"
                  disabled={!draft.trim()}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m22 2-7 20-4-9-9-4Z" />
                    <path d="M22 2 11 13" />
                  </svg>
                </button>
              </form>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
