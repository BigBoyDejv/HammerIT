"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { formatTimeSk, getInitials } from "@/lib/constants";
import {
  messageService,
  type ConversationWithMeta,
  type MessageWithSender,
} from "@/lib/services/messageService";
import { createClient } from "@/utils/supabase/client";
import {
  ArrowLeftIcon,
  CheckDoubleIcon,
  CheckIcon,
  SearchIcon,
  SendIcon,
} from "../../components/Icons";
import { usePortal } from "../../components/PortalShell";

function MessagesInner() {
  const searchParams = useSearchParams();
  const targetUserParam = searchParams.get("user");
  const { userId, profile, refreshUnreadCounts } = usePortal();

  const [conversations, setConversations] = useState<ConversationWithMeta[]>(
    [],
  );
  const [selected, setSelected] = useState<ConversationWithMeta | null>(null);
  const [messages, setMessages] = useState<MessageWithSender[]>([]);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [showMobileThread, setShowMobileThread] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  const getOtherParticipant = useCallback(
    (conv: ConversationWithMeta) =>
      conv.participant_1 === userId ? conv.participant2 : conv.participant1,
    [userId],
  );

  const scrollToBottom = useCallback(() => {
    window.setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, 60);
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const list = await messageService.getUserConversations(userId);
      setConversations(list);
      return list;
    } catch (err) {
      console.error("Failed loading conversations:", err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const openConversation = useCallback(
    async (conv: ConversationWithMeta) => {
      setSelected(conv);
      setShowMobileThread(true);
      try {
        const msgs = await messageService.getMessages(conv.id);
        setMessages(msgs);
        await messageService.markAsRead(conv.id, userId);
        setConversations((prev) =>
          prev.map((c) => (c.id === conv.id ? { ...c, unread_count: 0 } : c)),
        );
        void refreshUnreadCounts();
        scrollToBottom();
      } catch (err) {
        console.error("Failed loading messages:", err);
      }
    },
    [userId, refreshUnreadCounts, scrollToBottom],
  );

  // Initial load + handle ?user= query param
  useEffect(() => {
    let active = true;
    async function init() {
      const list = await loadConversations();
      if (!active) return;

      if (targetUserParam && targetUserParam !== userId) {
        try {
          const conv = await messageService.getOrCreateConversation(
            userId,
            targetUserParam,
          );
          const refreshed = await loadConversations();
          if (!active) return;
          const found = refreshed.find((c) => c.id === conv.id);
          if (found) {
            void openConversation(found);
          }
        } catch (err) {
          console.error("Failed opening target conversation:", err);
        }
      } else if (list.length > 0 && window.innerWidth >= 768) {
        void openConversation(list[0]);
      }
    }
    void init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetUserParam, userId]);

  // Realtime subscriptions for active thread
  useEffect(() => {
    if (!selected) return;
    const convId = selected.id;
    const supabase = createClient();

    const msgSub = messageService.subscribeToMessages(convId, (newMsg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                last_message: {
                  content: newMsg.content,
                  created_at: newMsg.created_at,
                },
                last_message_at: newMsg.created_at,
              }
            : c,
        ),
      );
      if (newMsg.sender_id !== userId) {
        void messageService.markAsRead(convId, userId);
        void refreshUnreadCounts();
      }
      scrollToBottom();
    });

    const receiptSub = messageService.subscribeToReadReceipts(convId, () => {
      void messageService.getMessages(convId).then((msgs) => setMessages(msgs));
    });

    const typingSub = messageService.subscribeToTyping(convId, (data) => {
      if (data.userId === userId) return;
      setTypingUser(data.userName);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => {
        setTypingUser(null);
      }, 2500);
    });

    return () => {
      void supabase.removeChannel(msgSub);
      void supabase.removeChannel(receiptSub);
      void supabase.removeChannel(typingSub);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    };
  }, [selected, userId, refreshUnreadCounts, scrollToBottom]);

  function handleDraftChange(value: string) {
    setDraft(value);
    if (!selected) return;
    const now = Date.now();
    if (now - lastTypingSentRef.current > 2000) {
      lastTypingSentRef.current = now;
      messageService.broadcastTyping(selected.id, userId, profile.full_name);
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !draft.trim() || sending) return;
    const text = draft.trim();
    setDraft("");
    setSending(true);
    try {
      await messageService.sendMessage(selected.id, userId, text);
      scrollToBottom();
    } catch (err) {
      console.error("Failed sending message:", err);
      setDraft(text);
    } finally {
      setSending(false);
    }
  }

  const filteredConversations = conversations.filter((conv) => {
    const other = getOtherParticipant(conv);
    return (other?.full_name ?? "")
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });

  const selectedOther = selected ? getOtherParticipant(selected) : null;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-5 md:py-6 flex-1 flex flex-col">
      <div className="flex-1 rounded-[12px] bg-light-surface border border-divider overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[calc(100dvh-13rem)] md:h-[calc(100dvh-12rem)]">
        {/* Conversation List */}
        <aside
          className={cn(
            "border-r border-divider flex flex-col min-h-0",
            showMobileThread && "hidden md:flex",
          )}
        >
          <div className="p-4 border-b border-divider flex flex-col gap-3">
            <h1 className="font-display text-[20px] font-bold text-light-on-surface">
              Správy
            </h1>
            <div className="relative">
              <SearchIcon className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Hľadať konverzáciu…"
                className="w-full min-h-[40px] pl-9 pr-3 rounded-[8px] bg-light-surface-container border border-divider text-[13px] focus:outline-none focus:border-light-outline-strong"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-divider">
            {loading ? (
              <div className="p-5 text-[13px] text-light-on-surface-variant">
                Načítavam konverzácie…
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-light-on-surface-variant">
                Zatiaľ nemáte žiadne konverzácie. Napíšte majstrovi alebo
                klientovi z detailu dopytu.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const other = getOtherParticipant(conv);
                const isSelected = selected?.id === conv.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => openConversation(conv)}
                    className={cn(
                      "w-full text-left p-4 flex items-start gap-3 transition-colors cursor-pointer",
                      isSelected
                        ? "bg-amber-50/70"
                        : "hover:bg-light-surface-container-low",
                    )}
                  >
                    <div className="w-10 h-10 rounded-full bg-carbon-steel text-craft-amber text-[13px] font-bold flex items-center justify-center shrink-0">
                      {getInitials(other?.full_name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-semibold text-light-on-surface truncate">
                          {other?.full_name || "Používateľ"}
                        </span>
                        <span className="text-[11px] text-light-on-surface-variant shrink-0">
                          {formatTimeSk(conv.last_message?.created_at)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-[12px] text-light-on-surface-variant truncate">
                          {conv.last_message?.content || "Nová konverzácia"}
                        </span>
                        {(conv.unread_count ?? 0) > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-craft-amber text-on-craft-amber text-[10px] font-bold flex items-center justify-center shrink-0">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Thread */}
        <section
          className={cn(
            "md:col-span-2 flex flex-col min-h-0 bg-light-surface-container-low",
            !showMobileThread && "hidden md:flex",
          )}
        >
          {!selected ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center text-[14px] text-light-on-surface-variant">
              Vyberte konverzáciu zo zoznamu vľavo.
            </div>
          ) : (
            <>
              <header className="px-4 py-3 bg-light-surface border-b border-divider flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowMobileThread(false)}
                  aria-label="Späť na zoznam správ"
                  className="md:hidden w-9 h-9 rounded-[8px] border border-divider inline-flex items-center justify-center"
                >
                  <ArrowLeftIcon className="w-4 h-4" />
                </button>
                <div className="w-9 h-9 rounded-full bg-carbon-steel text-craft-amber text-[12px] font-bold flex items-center justify-center shrink-0">
                  {getInitials(selectedOther?.full_name)}
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-light-on-surface truncate">
                    {selectedOther?.full_name || "Používateľ"}
                  </p>
                  {typingUser && (
                    <p className="text-[11px] text-craft-amber font-medium">
                      {typingUser} píše…
                    </p>
                  )}
                </div>
              </header>

              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5">
                {messages.length === 0 ? (
                  <p className="text-center text-[13px] text-light-on-surface-variant my-auto">
                    Napíšte prvú správu.
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.sender_id === userId;
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "max-w-[82%] sm:max-w-[70%] rounded-[12px] px-4 py-2.5 text-[14px] leading-[20px] whitespace-pre-line",
                          isMine
                            ? "self-end bg-carbon-steel text-light-surface"
                            : "self-start bg-light-surface border border-divider text-light-on-surface",
                        )}
                      >
                        <p>{msg.content}</p>
                        <div
                          className={cn(
                            "flex items-center justify-end gap-1 mt-1 text-[10px]",
                            isMine
                              ? "text-dark-on-surface-variant"
                              : "text-light-on-surface-variant",
                          )}
                        >
                          <span>{formatTimeSk(msg.created_at)}</span>
                          {isMine &&
                            (msg.read_at ? (
                              <CheckDoubleIcon className="w-3.5 h-3.5 text-craft-amber" />
                            ) : (
                              <CheckIcon className="w-3.5 h-3.5" />
                            ))}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-3 bg-light-surface border-t border-divider flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  placeholder="Napíšte správu…"
                  className="flex-1 min-h-[44px] px-4 rounded-[8px] bg-light-surface-container border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Odoslať správu"
                  className="w-11 h-11 rounded-[8px] bg-craft-amber text-on-craft-amber inline-flex items-center justify-center hover:opacity-95 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <SendIcon className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-6xl mx-auto px-4 py-8 text-[14px] text-light-on-surface-variant">
          Načítavam správy…
        </div>
      }
    >
      <MessagesInner />
    </Suspense>
  );
}
