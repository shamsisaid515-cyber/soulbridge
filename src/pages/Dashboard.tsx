/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { getSupabase } from '../lib/supabase';
import type { User } from '../types';
import { 
  MessageSquare, 
  Sparkles, 
  UserPlus, 
  Stethoscope, 
  Settings, 
  LogOut,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import ChatWindow from '../components/chat/ChatWindow';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, match, isMatching, setIsMatching, setMatch, setActiveSession, activeSession } = useStore();
  const prefersReducedMotion = useReducedMotion();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let supabase: ReturnType<typeof getSupabase>;
    try {
      supabase = getSupabase();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Supabase is not configured.');
      return () => { active = false; };
    }

    const refreshMatch = async () => {
      const { data, error: matchError } = await supabase.rpc('get_active_match');
      if (matchError) throw matchError;
      const row = data?.[0];
      if (active) {
        setMatch(row ? toPeer(row) : null);
        if (!row) setActiveSession(null);
      }
    };

    void refreshMatch().catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not load your peer connection.');
    });

    const channel = supabase
      .channel(`matches-${user?.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => {
        void refreshMatch().catch((cause) => {
          if (active) setError(cause instanceof Error ? cause.message : 'Could not refresh your peer connection.');
        });
      })
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [setActiveSession, setMatch, user?.id]);

  const startMatching = async () => {
    setIsMatching(true);
    setError('');
    setNotice('');
    try {
      if (!user?.id) throw new Error('Your private session is not ready yet. Please reload and try again.');
      const { data, error: matchError } = await getSupabase().rpc('request_peer_match', {
        p_topics: user.tags,
        p_intensity: user.intensity,
      });
      if (matchError) throw matchError;

      // Artificial delay for scanning animation
      await new Promise(r => setTimeout(r, 2000));

      const row = data?.[0];
      if (row) {
        setMatch(toPeer(row));
      } else {
        setNotice('No peer is available just yet. Your request is active for a short time; you can try again or talk with SoulAI.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not start peer matching. Please try again.');
    } finally {
      setIsMatching(false);
    }
  };

  const leaveMatch = async () => {
    if (!match?.matchId) return;
    setError('');
    try {
      const { error: leaveError } = await getSupabase().rpc('leave_match', { p_match_id: match.matchId });
      if (leaveError) throw leaveError;
      setMatch(null);
      setActiveSession(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not close the peer connection.');
    }
  };

  const signOut = async () => {
    setError('');
    try {
      const { error: signOutError } = await getSupabase().auth.signOut();
      if (signOutError) throw signOutError;
      useStore.getState().setUser(null);
      setMatch(null);
      setActiveSession(null);
      navigate('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not end your private session.');
    }
  };

  const openChat = (isAI = false) => {
    if (isAI) {
      navigate('/ai-support');
      return;
    }
    
    if (match?.matchId) {
      setActiveSession({
        matchId: match.matchId,
        targetUserId: match.id,
        messages: [
          {
            id: 'sys-1',
            senderId: 'system',
            text: `You have been matched with ${match.name}. You both selected ${match.tags[0]?.toLowerCase() ?? 'peer support'}. Say hello!`,
            timestamp: Date.now(),
            type: 'human',
            isSystem: true
          }
        ],
        isAI: false,
        isTyping: false
      });
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-transparent">
      {/* Sidebar */}
      <aside className="w-full lg:w-24 border-b lg:border-r border-white/10 flex lg:flex-col items-center py-4 lg:py-8 px-4 justify-between z-20 bg-[#2E2229]">
        <div className="flex lg:flex-col items-center gap-8">
          <div className="w-12 h-12 bg-gradient-to-tr from-[#EFAE93] to-[#D3A0B7] rounded-2xl flex items-center justify-center shadow-lg">
            <HeartIcon className="text-black w-6 h-6" />
          </div>
          <nav className="flex lg:flex-col gap-6">
            <button className="p-3 text-[#EFAE93] bg-[#EFAE93]/10 rounded-2xl">
              <MessageSquare className="w-6 h-6" />
            </button>
            <button 
              onClick={() => navigate('/therapists')}
              className="p-3 text-[#F5ECE7]/70 hover:text-[#FFF7F1] transition-colors"
            >
              <Stethoscope className="w-6 h-6" />
            </button>
            <button 
              onClick={() => navigate('/ai-support')}
              className="p-3 text-[#F5ECE7]/70 hover:text-[#FFF7F1] transition-colors"
            >
              <Sparkles className="w-6 h-6" />
            </button>
          </nav>
        </div>
        <div className="flex lg:flex-col gap-6">
          <button className="p-3 text-[#F5ECE7]/70 hover:text-[#FFF7F1] transition-colors">
            <Settings className="w-6 h-6" />
          </button>
          <button 
            onClick={() => void signOut()}
            className="p-3 text-[#E37870]/80 hover:text-[#F09187] transition-colors"
          >
            <LogOut className="w-6 h-6" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 lg:p-10 space-y-8 relative">
        <header className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl font-sans font-light leading-tight">Good evening, <span className="text-[#EFAE93] italic">{user?.isAnonymous ? 'Friend' : user?.name || 'Friend'}</span></h1>
            <p className="text-[#F5ECE7]/75 mt-1">We're glad <span className="text-[#F2B69B]">you're here.</span> How are you holding up?</p>
          </div>
          <div className="flex gap-4">
             <button className="button-danger">
               <ShieldAlert className="w-4 h-4" /> Distress Exit
             </button>
          </div>
        </header>
        {(error || notice) && (
          <p role={error ? 'alert' : 'status'} className={`rounded-2xl border px-4 py-3 text-sm ${error ? 'border-red-300/20 bg-red-400/10 text-red-200' : 'border-white/10 bg-white/5 text-white/60'}`}>
            {error || notice}
          </p>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Active Peer Card */}
          <section className="lg:col-span-2 space-y-6">
            <h2 className="text-[10px] font-bold text-[#F5ECE7]/65 uppercase tracking-[0.2em] px-2">Your Peer Connection</h2>
            
            {!match && !isMatching && (
              <motion.div 
                whileHover={{ y: -5 }}
                className="glass-card p-12 text-center space-y-6 border-dashed"
              >
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto border border-white/5">
                  <UserPlus className="w-10 h-10 text-[#EFAE93]/80" />
                </div>
                <div>
                  <h3 className="text-2xl font-light mb-2">Find your bridge</h3>
                  <p className="text-[#F5ECE7]/70 max-w-sm mx-auto font-light leading-relaxed">
                    We'll match you with someone going through similar experiences. You can stop or skip anytime.
                  </p>
                </div>
                <button 
                  onClick={startMatching}
                  className="button-primary"
                >
                  Find a match
                </button>
              </motion.div>
            )}

            {isMatching && (
              <div className="glass-card p-12 text-center space-y-8 min-h-[300px] flex flex-col justify-center">
                <div className="relative w-24 h-24 mx-auto">
                   <motion.div 
                    animate={prefersReducedMotion ? { opacity: 0.18 } : { scale: [1, 1.42, 1], opacity: [0.1, 0.28, 0.1] }}
                    transition={prefersReducedMotion ? { duration: 0 } : { repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
                    className="absolute inset-0 bg-[#EFAE93]/20 rounded-full"
                   />
                   <div className="absolute inset-4 bg-gradient-to-tr from-[#EFAE93] to-[#D3A0B7] rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(239,174,147,0.28)]">
                      <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                   </div>
                </div>
                <p role="status" aria-live="polite" className="text-xl font-light text-[#F2B69B] italic">Scanning for a safe presence...</p>
              </div>
            )}

            {match && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-10 flex flex-col md:flex-row gap-10 items-center bg-white/[0.04]"
              >
                <div className="w-24 h-24 bg-gradient-to-b from-[#EFAE93] to-[#60424D] rounded-[40px] flex items-center justify-center text-[#38242A] font-light text-4xl border border-white/15">
                  {match.name[0]}
                </div>
                <div className="flex-1 text-center md:text-left space-y-6">
                  <div>
                    <h3 className="text-3xl font-light tracking-tight">{match.name} <span className="text-xs text-[#F5ECE7]/65 ml-2 font-bold uppercase tracking-widest leading-none">• Peer Support</span></h3>
                    <div className="flex flex-wrap gap-2 mt-4 justify-center md:justify-start">
                      {match.tags.map(t => (
                        <span key={t} className="px-3 py-1 bg-white/5 text-[#F5ECE7]/80 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-[#F5ECE7]/70 italic font-light">"Both of you are navigating {match.tags[0]?.toLowerCase() ?? 'a similar moment'}..."</p>
                  <div className="flex gap-4 justify-center md:justify-start pt-2">
                    <button 
                      onClick={() => openChat()}
                      className="button-primary px-10 flex items-center gap-2"
                    >
                      Open Chat <ArrowRight className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => void leaveMatch()}
                      className="button-secondary"
                    >
                      Skip match
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </section>

          {/* Right Column */}
          <section className="space-y-8">
             <div className="glass-card p-8 space-y-6 bg-white/[0.02]">
                <h2 className="text-[10px] font-bold text-[#F2B69B] uppercase tracking-[0.2em]">Support Center</h2>
                <div className="grid gap-4">
                   <button 
                    onClick={() => navigate('/ai-support')}
                    className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-all"
                   >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#D3A0B7]/15 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-[#D3A0B7]" />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-medium">Talk to SoulAI</p>
                          <p className="text-[10px] text-[#F5ECE7]/70 font-light">Instant, non-judgmental support</p>
                        </div>
                      </div>
                      <div className="w-2 h-2 rounded-full bg-[#D3A0B7] shadow-[0_0_8px_rgba(211,160,183,0.35)]"></div>
                   </button>
                   <button 
                    onClick={() => navigate('/therapists')}
                    className="w-full flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-all"
                   >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center">
                          <Stethoscope className="w-5 h-5 text-teal-400" />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-medium">Therapist</p>
                          <p className="text-[10px] text-[#F5ECE7]/70 font-light">Book professional sessions</p>
                        </div>
                      </div>
                      <span className="text-[10px] text-[#F5ECE7]/60 font-bold">4 MIN</span>
                   </button>
                </div>
             </div>

             <div className="glass-card p-8 bg-gradient-to-br from-[#EFAE93]/10 to-transparent flex flex-col min-h-[220px]">
                <h2 className="text-[10px] font-bold text-[#F5ECE7]/65 uppercase tracking-[0.2em] mb-4">Daily Reflection</h2>
                <div className="space-y-8 flex flex-col justify-center flex-1">
                   <p className="text-xl font-light text-[#F5ECE7]/90 leading-snug italic">"How heavy is your heart feeling right now?"</p>
                   <div className="space-y-4">
                      <div className="relative w-full h-1 bg-white/10 rounded-full">
                         <div className="absolute left-0 top-0 h-full w-1/3 bg-[#EFAE93] rounded-full shadow-[0_0_12px_rgba(239,174,147,0.3)]" />
                         <div className="absolute left-1/3 -top-2 w-5 h-5 bg-[#FFF7F1] border-4 border-[#EFAE93] rounded-full shadow-lg" />
                      </div>
                      <div className="flex justify-between text-[10px] text-[#F5ECE7]/60 uppercase font-bold tracking-[0.1em]">
                        <span>Light</span>
                        <span>Balanced</span>
                        <span>Heavy</span>
                      </div>
                   </div>
                </div>
             </div>
          </section>
        </div>

        {/* Floating Chat Overlay for Human Chat */}
        {activeSession && !activeSession.isAI && (
          <div className="fixed inset-0 lg:inset-y-10 lg:right-10 lg:left-auto lg:w-[480px] z-50">
             <ChatWindow onClose={() => setActiveSession(null)} />
          </div>
        )}
      </main>
    </div>
  );
}

function toPeer(row: {
  match_id: string;
  peer_id: string;
  peer_display_name: string;
  peer_is_anonymous: boolean;
  shared_topics: string[];
}): User {
  return {
    id: row.peer_id,
    matchId: row.match_id,
    name: row.peer_display_name,
    isAnonymous: row.peer_is_anonymous,
    onboarded: true,
    tags: row.shared_topics ?? [],
    intensity: 5,
    currentStruggle: '',
  };
}

function HeartIcon(props: any) {
  return (
    <svg 
      {...props} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}
