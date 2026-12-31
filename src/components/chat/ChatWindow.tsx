/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Send,
  X,
} from 'lucide-react';
import { useStore } from '../../store';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { getSupabase } from '../../lib/supabase';
import type { Message } from '../../types';
import type { AiSupportStatus } from '../../lib/ai-support-contract';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ChatWindowProps {
  onClose: () => void;
  isAISession?: boolean;
  aiAvailability?: AiSupportStatus;
}

export default function ChatWindow({ onClose, isAISession = false, aiAvailability = 'configured' }: ChatWindowProps) {
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const { activeSession, addMessage, setSessionMessages, match, user } = useStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const matchId = activeSession?.matchId;
    if (!matchId || isAISession) return;

    let active = true;
    let supabase: ReturnType<typeof getSupabase>;
    try {
      supabase = getSupabase();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Supabase is not configured.');
      return () => { active = false; };
    }
    const loadMessages = async () => {
      const { data, error: loadError } = await supabase
        .from('messages')
        .select('id, sender_id, body, created_at')
        .eq('match_id', matchId)
        .order('created_at', { ascending: true });

      if (loadError) throw loadError;
      if (active) {
        const systemMessages = activeSession?.messages.filter((message) => message.isSystem) ?? [];
        setSessionMessages([...systemMessages, ...(data ?? []).map(toMessage)]);
      }
    };

    void loadMessages().catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not load messages.');
    });

    const channel = supabase
      .channel(`messages-${matchId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `match_id=eq.${matchId}`,
      }, (payload) => {
        if (active) addMessage(toMessage(payload.new as MessageRow));
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' && active) setError('Live chat could not connect. Messages will still be saved.');
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [activeSession?.matchId, addMessage, isAISession, setSessionMessages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeSession?.messages]);

  const handleSend = async () => {
    if (!inputText.trim()) return;
    const text = inputText.trim();
    setError('');

    if (isAISession) {
      addMessage({
        id: crypto.randomUUID(),
        senderId: 'me',
        text,
        timestamp: Date.now(),
        type: 'ai',
      });
      setInputText('');
      return;
    }

    if (!activeSession?.matchId || !user?.id) {
      setError('The peer connection is no longer active.');
      return;
    }

    setSending(true);
    try {
      const { data, error: sendError } = await getSupabase()
        .from('messages')
        .insert({ match_id: activeSession.matchId, body: text })
        .select('id, sender_id, body, created_at')
        .single();
      if (sendError) throw sendError;
      addMessage(toMessage(data));
      setInputText('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your message could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const targetName = isAISession ? "AI Guide" : (match?.name || "Peer");
  const isOnline = isAISession && aiAvailability === 'configured';
  const canSend = !sending && (!isAISession || aiAvailability === 'configured');

  return (
    <div className={cn(
      "flex flex-col h-full glass-card border-white/10 shadow-2xl relative",
      isAISession && "bg-gradient-to-b from-[#EFAE93]/5 to-[#241A20]/40"
    )}>
      {/* Header */}
      <header className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-[#34262D] z-10">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border border-white/20",
            isAISession 
              ? "bg-gradient-to-b from-[#EFAE93] to-[#60424D]"
              : "bg-gradient-to-b from-[#D3A0B7]/25 to-[#241A20]/50"
          )}>
            {targetName[0]}
          </div>
          <div>
            <h4 className="text-sm font-medium flex items-center gap-2">
              {targetName}
              {isAISession && <span className="text-[9px] px-1.5 py-0.5 bg-[#D3A0B7]/15 text-[#F2B69B] rounded uppercase tracking-widest font-bold">SoulBridge AI</span>}
            </h4>
            <p className={cn(
              "text-[10px] flex items-center gap-1 font-bold tracking-tighter uppercase",
              isOnline ? "text-[#A8D8B8]" : "text-[#F5ECE7]/60"
            )}>
              <span className={cn("w-1 h-1 rounded-full", isOnline ? "bg-green-400" : "bg-white/10")} />
              {isAISession
                ? aiAvailability === 'configured'
                  ? 'Service configured'
                  : aiAvailability === 'checking'
                    ? 'Checking availability'
                    : 'Unavailable'
                : 'Peer support'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-full text-xs font-medium border border-white/10 transition-colors">
            Safety Options
          </button>
          <button className="p-2 text-[#F5ECE7]/70 hover:text-[#FFF7F1] transition-colors" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Messages area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6"
      >
        <div className="h-4" />
        
        {activeSession?.messages.map((msg) => {
          if (msg.isSystem) {
             return (
               <div key={msg.id} className="text-center">
                  <span className="px-4 py-1.5 bg-white/5 text-[#F5ECE7]/70 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10">
                    {msg.text}
                  </span>
               </div>
             );
          }

          const isMe = msg.senderId === 'me' || msg.senderId === user?.id;
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={cn(
                "flex w-full",
                isMe ? "justify-end" : "justify-start"
              )}
            >
              <div className={cn(
                "max-w-[85%] px-5 py-4 rounded-2xl border",
                isMe 
                  ? "bg-[#765364]/70 text-[#FFF7F1] rounded-tr-none border-white/15"
                  : "bg-[#FFF1E8]/[0.07] text-[#F5ECE7]/90 rounded-tl-none border-white/10"
              )}>
                {msg.type === 'ai' && !isMe && (
                   <p className="text-[10px] uppercase tracking-widest text-[#F2B69B] mb-2 font-bold">SoulAI Response</p>
                )}
                <p className={cn(
                  "text-[14px] leading-relaxed",
                  msg.type === 'ai' && !isMe && "italic text-[#F2B69B] font-light"
                )}>{msg.text}</p>
                <p className={cn(
                  "text-[10px] mt-2 font-medium opacity-20",
                  isMe ? "text-right" : "text-left"
                )}>
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Input area */}
      <footer className="p-4 bg-[#34262D] border-t border-white/10">
        <div className="bg-white/5 border border-white/10 rounded-2xl flex items-center p-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            disabled={!canSend}
            placeholder="Type something safe..."
            className="bg-transparent flex-1 px-4 text-sm outline-none placeholder:text-[#F5ECE7]/60 h-10"
          />
          <button 
            onClick={() => void handleSend()}
            disabled={!inputText.trim() || !canSend}
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
              inputText.trim() 
                ? "bg-[#EFAE93] text-[#38242A] hover:bg-[#FFC0A6] shadow-lg shadow-[#EFAE93]/20"
                : "bg-white/5 text-[#F5ECE7]/60"
            )}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        {error && <p role="alert" className="mt-2 text-center text-xs text-red-300">{error}</p>}
        <div className="mt-3 flex justify-center gap-6">
           <span className="text-[9px] text-[#F5ECE7]/65 uppercase tracking-[0.2em] font-bold">
             {isAISession ? 'Only in this session' : 'Saved to this conversation'}
           </span>
           <span className="text-[9px] text-[#F5ECE7]/65 uppercase tracking-[0.2em] font-bold">
             {isAISession ? 'Only visible to you' : 'Visible to matched peers'}
           </span>
        </div>
      </footer>
    </div>
  );
}

interface MessageRow {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

function toMessage(row: MessageRow): Message {
  return {
    id: row.id,
    senderId: row.sender_id,
    text: row.body,
    timestamp: new Date(row.created_at).getTime(),
    type: 'human',
  };
}
