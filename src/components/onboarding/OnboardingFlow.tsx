/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../../store';
import { ChevronRight, ChevronLeft, Heart, Ghost, User } from 'lucide-react';
import { ensureAnonymousSession, getSupabase, restoreProfile } from '../../lib/supabase';

const STEPS = [
  {
    id: 'identity',
    title: "How would you like to be seen?",
    description: "Your privacy is our priority. You can stay anonymous or use your name."
  },
  {
    id: 'struggle',
    title: "What are you going through?",
    description: "Your selected topics guide peer matching. The optional note stays in this session and is sent to the AI provider only if you use SoulAI."
  },
  {
    id: 'intensity',
    title: "How intense is this feeling?",
    description: "Scale of 1 (Managing) to 10 (Overwhelming)."
  }
];

const TAGS = ['Grief', 'Anxiety', 'Stress', 'Relationships', 'Depression', 'Work', 'Health', 'General Support'];

export default function OnboardingFlow() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { user, setUser, updateOnboarding, completeOnboarding } = useStore();

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        const authUser = await ensureAnonymousSession();
        const profile = await restoreProfile();
        if (!active) return;

        setUser(profile ?? {
          id: authUser.id,
          name: '',
          isAnonymous: true,
          onboarded: false,
          tags: [],
          intensity: 5,
          currentStruggle: '',
        });
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not connect to the account service.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void initialize();
    return () => { active = false; };
  }, [setUser]);

  const handleNext = async () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      if (!user?.id) {
        setError('Your private session is not ready yet. Please try again.');
        return;
      }

      setSaving(true);
      setError('');
      try {
        const { error: saveError } = await getSupabase()
          .from('profiles')
          .upsert({
            id: user.id,
            display_name: user.isAnonymous ? null : user.name.trim() || null,
            is_anonymous: user.isAnonymous,
            topics: user.tags,
            intensity: user.intensity,
            updated_at: new Date().toISOString(),
          });
        if (saveError) throw saveError;
        completeOnboarding();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Your profile could not be saved. Please try again.');
      } finally {
        setSaving(false);
      }
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const currentStep = STEPS[step];

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center p-6 text-white/60">Preparing your private session…</div>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-xl">
        <div
          className="mb-12 flex justify-center gap-2"
          role="progressbar"
          aria-label="Getting started"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
        >
          {STEPS.map((_, i) => (
            <div 
              key={i} 
              aria-hidden="true"
              className={`h-1.5 rounded-full transition-all duration-500 ${i <= step ? 'w-12 bg-[#EFAE93]' : 'w-4 bg-[#FFF1E8]/20'}`}
            />
          ))}
        </div>

        <div className="glass-card p-10 relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 14, scale: 0.99 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14, scale: 0.99 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-8"
            >
              <div>
                <h2 className="text-3xl font-serif font-bold mb-3">{currentStep.title}</h2>
                <p className="text-[#E9D8D1]/75 leading-relaxed">{currentStep.description}</p>
              </div>

              {step === 0 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <motion.button
                      onClick={() => updateOnboarding({ isAnonymous: true })}
                      aria-pressed={user?.isAnonymous}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-4 ${user?.isAnonymous ? 'border-[#EFAE93] bg-[#EFAE93]/10' : 'border-white/10 hover:border-white/20'}`}
                    >
                      <Ghost className={`w-10 h-10 ${user?.isAnonymous ? 'text-[#EFAE93]' : 'text-[#F5ECE7]/60'}`} />
                      <span className="font-semibold text-sm tracking-tight">Anonymous</span>
                    </motion.button>
                    <motion.button
                      onClick={() => updateOnboarding({ isAnonymous: false })}
                      aria-pressed={!user?.isAnonymous}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-4 ${!user?.isAnonymous ? 'border-[#EFAE93] bg-[#EFAE93]/10' : 'border-white/10 hover:border-white/20'}`}
                    >
                      <User className={`w-10 h-10 ${!user?.isAnonymous ? 'text-[#EFAE93]' : 'text-[#F5ECE7]/60'}`} />
                      <span className="font-semibold text-sm tracking-tight">Use Name</span>
                    </motion.button>
                  </div>
                  {!user?.isAnonymous && (
                    <input
                      value={user?.name ?? ''}
                      onChange={(event) => updateOnboarding({ name: event.target.value })}
                      maxLength={80}
                      placeholder="Name to use (optional)"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 outline-none focus:ring-2 focus:ring-[#EFAE93]/30 text-white/90 placeholder:text-[#F5ECE7]/55"
                    />
                  )}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <textarea
                    value={user?.currentStruggle}
                    onChange={(e) => updateOnboarding({ currentStruggle: e.target.value })}
                    placeholder="Describe what's on your mind... (optional)"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 focus:ring-2 focus:ring-[#EFAE93]/30 min-h-[120px] resize-none outline-none text-white/90 placeholder:text-[#F5ECE7]/55"
                  />
                  <div className="flex flex-wrap gap-2">
                    {TAGS.map(tag => (
                      <button
                        key={tag}
                        onClick={() => {
                          const tags = user?.tags || [];
                          if (tags.includes(tag)) {
                            updateOnboarding({ tags: tags.filter(t => t !== tag) });
                          } else {
                            updateOnboarding({ tags: [...tags, tag] });
                          }
                        }}
                        aria-pressed={user?.tags.includes(tag)}
                        whileTap={{ scale: 0.95 }}
                        className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border ${user?.tags.includes(tag) ? 'bg-[#EFAE93] text-[#38242A] border-[#EFAE93]' : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10'}`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-12 py-6">
                  <div className="relative">
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={user?.intensity || 5}
                      aria-label="How intense this feeling is"
                      aria-valuetext={`${user?.intensity || 5} out of 10`}
                      onChange={(e) => updateOnboarding({ intensity: parseInt(e.target.value) })}
                      className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#EFAE93]"
                    />
                    <div className="flex justify-between mt-4 text-[10px] font-bold text-[#F5ECE7]/65 uppercase tracking-widest">
                      <span>Light</span>
                      <span>Heavy</span>
                    </div>
                  </div>
                  <div className="text-center">
                    <span className="text-7xl font-sans font-light text-[#EFAE93]">{user?.intensity}</span>
                  </div>
                </div>
              )}

              <div className="flex gap-4 pt-4">
                {step > 0 && (
                  <motion.button onClick={handleBack} whileTap={{ scale: 0.97 }} className="button-secondary px-6">
                    <ChevronLeft className="w-5 h-5" />
                  </motion.button>
                )}
                <motion.button onClick={handleNext} whileTap={{ scale: 0.98 }} className="button-primary flex-1 flex justify-center items-center gap-2">
                  {saving ? 'Saving…' : step === STEPS.length - 1 ? 'Start Healing' : 'Continue'}
                  <ChevronRight className="w-5 h-5" />
                </motion.button>
              </div>
              {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            </motion.div>
          </AnimatePresence>
        </div>
        
        <p className="text-center mt-8 text-[#F2B69B] text-sm">
          Early preview. Avoid entering sensitive details; SoulBridge is not a crisis service.
        </p>
      </div>
    </div>
  );
}
