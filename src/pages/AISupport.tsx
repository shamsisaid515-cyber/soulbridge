/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, MessageCircle, ArrowLeft, Heart, Info } from 'lucide-react';
import { useStore } from '../store';
import ChatWindow from '../components/chat/ChatWindow';

export default function AISupport() {
  const navigate = useNavigate();
  const { user, setActiveSession, activeSession, addMessage } = useStore();
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    // Initialize AI session if not exists
    if (!activeSession || !activeSession.isAI) {
      setActiveSession({
        matchId: 'ai',
        targetUserId: 'ai-guide',
        messages: [
          {
            id: 'ai-init',
            senderId: 'ai',
            text: "Hello. I'm your AI guide. I'm here to listen, offer support, and help you navigate your feelings in a safe, non-judgmental way. How are you feeling right now?",
            timestamp: Date.now(),
            type: 'ai'
          }
        ],
        isAI: true,
        isTyping: false
      });
    }
  }, []);

  // Listen for new human messages to trigger AI response
  useEffect(() => {
    const lastMessage = activeSession?.messages[activeSession.messages.length - 1];
    if (activeSession?.isAI && lastMessage && lastMessage.senderId === 'me' && !isProcessing) {
      handleAIResponse(lastMessage.text);
    }
  }, [activeSession?.messages]);

  const handleAIResponse = async (userText: string) => {
    setIsProcessing(true);
    
    try {
      const response = await fetch('/api/ai-support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          tags: user?.tags ?? [],
          intensity: user?.intensity ?? 5,
          currentStruggle: user?.currentStruggle ?? '',
        }),
      });
      const result: { response?: unknown; error?: unknown } = await response.json();

      if (!response.ok) {
        throw new Error(typeof result.error === 'string' ? result.error : 'The AI guide is unavailable right now.');
      }

      if (typeof result.response !== 'string') {
        throw new Error('The AI guide returned an unexpected response. Please try again.');
      }
      
      addMessage({
        id: Math.random().toString(36).substr(2, 9),
        senderId: 'ai',
        text: result.response,
        timestamp: Date.now(),
        type: 'ai'
      });
    } catch (error) {
      console.error("AI Error:", error);
      addMessage({
        id: 'error',
        senderId: 'ai',
        text: error instanceof Error ? error.message : 'The AI guide is unavailable right now. Please try again later.',
        timestamp: Date.now(),
        type: 'ai'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-screen flex flex-col items-center p-4 lg:p-10">
      <div className="w-full max-w-4xl flex-1 flex flex-col gap-6">
      <header className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-[#34262D] rounded-t-[40px]">
        <div className="flex items-center gap-4">
           <button 
            onClick={() => navigate('/dashboard')}
            className="p-2 hover:bg-white/5 rounded-full transition-all text-[#F5ECE7]/70 hover:text-[#FFF7F1]"
           >
            <ArrowLeft className="w-6 h-6" />
           </button>
           <div>
              <h1 className="text-xl font-sans font-light flex items-center gap-2">
                AI Support Space <Sparkles className="w-5 h-5 text-[#EFAE93]" />
              </h1>
              <p className="text-[10px] text-[#F5ECE7]/65 font-bold uppercase tracking-widest pl-0.5">Private & Secure</p>
           </div>
        </div>
        <button className="px-6 py-2 bg-[#E37870]/10 text-[#F09187] border border-[#E37870]/35 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-[#E37870]/20 transition-all">
          Distress Exit
        </button>
      </header>

      <div className="flex-1 min-h-0 glass-card !rounded-t-none border-t-0 bg-transparent">
        <ChatWindow onClose={() => navigate('/dashboard')} isAISession={true} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
         {[
           { label: "Meditation Help", icon: Heart },
           { label: "Anxiety Tips", icon: MessageCircle },
           { label: "Sleep Support", icon: Sparkles },
           { label: "Safety Info", icon: Info },
         ].map((item, i) => (
           <button 
            key={i}
            className="glass-card p-6 flex flex-col items-center gap-3 hover:bg-white/5 transition-all group bg-white/[0.01]"
           >
             <item.icon className="w-6 h-6 text-[#EFAE93]/75 group-hover:scale-110 group-hover:text-[#F2B69B] transition-all" />
             <span className="text-[9px] font-bold text-[#F5ECE7]/65 uppercase tracking-[0.2em]">{item.label}</span>
           </button>
         ))}
      </div>
      </div>
    </div>
  );
}
