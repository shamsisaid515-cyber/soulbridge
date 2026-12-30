/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowDownRight, ArrowUpRight, Heart, Menu, MessageCircle, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './Landing.css';

export default function Landing() {
  const navigate = useNavigate();
  const startPreview = () => navigate('/onboarding');

  return (
    <main className="landing-site">
      <header className="landing-header">
        <a className="landing-brand" href="/" aria-label="SoulBridge home">
          <span className="landing-brand__symbol"><Heart aria-hidden="true" /></span>
          <span>SoulBridge</span>
        </a>

        <nav className="landing-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#support">Support options</a>
          <a href="#good-to-know">Good to know</a>
        </nav>

        <details className="landing-mobile-nav">
          <summary aria-label="Open navigation"><Menu aria-hidden="true" /></summary>
          <nav aria-label="Mobile navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#support">Support options</a>
            <a href="#good-to-know">Good to know</a>
          </nav>
        </details>

        <button className="landing-header__cta" onClick={startPreview}>
          Explore the preview <ArrowUpRight aria-hidden="true" />
        </button>
      </header>

      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="landing-hero__copy">
          <h1 id="landing-title">You don’t have to carry it <em>all by yourself.</em></h1>
          <p className="landing-hero__intro">
            SoulBridge helps you put what’s on your mind into words, then explore peer support or an AI guide at your own pace.
          </p>
          <div className="landing-hero__actions">
            <button className="landing-button landing-button--primary" onClick={startPreview}>
              Take a first step <ArrowUpRight aria-hidden="true" />
            </button>
            <a className="landing-text-link" href="#how-it-works">
              See how it works <ArrowDownRight aria-hidden="true" />
            </a>
          </div>
          <p className="landing-hero__note">No name is required to explore the check-in.</p>
        </div>

        <aside className="landing-preview" aria-label="Illustrative SoulBridge check-in preview">
          <div className="landing-preview__header">
            <span className="landing-preview__brand"><Heart aria-hidden="true" /> SoulBridge</span>
            <span className="landing-preview__badge">Sample screen</span>
          </div>
          <div className="landing-preview__body">
            <p className="landing-preview__step">A moment for you</p>
            <h2>What’s been taking up space lately?</h2>
            <p className="landing-preview__prompt">Choose a topic that feels close. You can share more, or keep it simple.</p>
            <div className="landing-preview__topics" aria-label="Example topics">
              <span className="landing-preview__topic landing-preview__topic--selected">Anxiety</span>
              <span className="landing-preview__topic">Work</span>
              <span className="landing-preview__topic">Relationships</span>
            </div>
            <div className="landing-preview__intensity">
              <div className="landing-preview__intensity-label">
                <span>How heavy does it feel?</span>
                <span>6 / 10</span>
              </div>
              <div className="landing-preview__track" role="meter" aria-label="Example intensity" aria-valuemin={1} aria-valuemax={10} aria-valuenow={6}>
                <span />
              </div>
              <div className="landing-preview__scale"><span>Manageable</span><span>A lot right now</span></div>
            </div>
          </div>
          <div className="landing-preview__foot">
            <span><span className="landing-preview__dot" aria-hidden="true" /> Illustrative preview</span>
            <span>Not a real conversation</span>
          </div>
        </aside>
      </section>

      <section className="landing-how" id="how-it-works" aria-labelledby="how-title">
        <div className="landing-section-heading">
          <h2 id="how-title">Begin with what you can share.</h2>
          <p>There’s no perfect way to explain how you feel. Start small; you’re in control of what comes next.</p>
        </div>
        <div className="landing-steps">
          <article className="landing-step">
            <span className="landing-step__mark" aria-hidden="true">A</span>
            <div><h3>Choose how to show up</h3><p>Explore anonymously or use a name. You can take the check-in one prompt at a time.</p></div>
          </article>
          <article className="landing-step">
            <span className="landing-step__mark" aria-hidden="true">B</span>
            <div><h3>Name what’s going on</h3><p>Pick topics that fit and set how intense things feel today. You can share only what feels right.</p></div>
          </article>
          <article className="landing-step">
            <span className="landing-step__mark" aria-hidden="true">C</span>
            <div><h3>Explore a kind of support</h3><p>Continue toward a peer connection or an AI guide. Each offers a different kind of conversation.</p></div>
          </article>
        </div>
      </section>

      <section className="landing-support" id="support" aria-labelledby="support-title">
        <div className="landing-support__heading">
          <h2 id="support-title">Support can start in more than one way.</h2>
          <p>Choose the kind of conversation that feels right for this moment.</p>
        </div>
        <div className="landing-support__options">
          <article className="landing-support-option">
            <div className="landing-support-option__icon"><MessageCircle aria-hidden="true" /></div>
            <div>
              <h3>A peer who understands</h3>
              <p>When peer matching is available, SoulBridge looks for people who selected similar topics and intensity levels.</p>
              <button className="landing-inline-link" onClick={startPreview}>Explore the check-in <ArrowUpRight aria-hidden="true" /></button>
            </div>
          </article>
          <article className="landing-support-option">
            <div className="landing-support-option__icon landing-support-option__icon--ai"><Sparkles aria-hidden="true" /></div>
            <div>
              <h3>An AI guide for reflection</h3>
              <p>Use an AI conversation to sort through a thought. It can offer reflection, but it isn’t a therapist or a person.</p>
              <a className="landing-inline-link" href="#good-to-know">Know the limits <ArrowDownRight aria-hidden="true" /></a>
            </div>
          </article>
        </div>
      </section>

      <section className="landing-care" id="good-to-know" aria-labelledby="care-title">
        <div className="landing-care__icon"><Heart aria-hidden="true" /></div>
        <div className="landing-care__copy">
          <h2 id="care-title">A gentle reminder about care.</h2>
          <p>SoulBridge is an early preview, not medical care, therapy, or an emergency service. Peer matching and AI replies depend on their services being available. Please don’t enter sensitive personal information here.</p>
          <p>If you may be in immediate danger, contact your local emergency number or a crisis support service in your area.</p>
        </div>
      </section>

      <section className="landing-close" id="start" aria-labelledby="close-title">
        <div>
          <h2 id="close-title">You can begin before you know what to say.</h2>
          <p>Take a look at the check-in. Share only what feels comfortable.</p>
        </div>
        <button className="landing-button landing-button--light" onClick={startPreview}>
          Explore the preview <ArrowUpRight aria-hidden="true" />
        </button>
      </section>

      <footer className="landing-footer">
        <a className="landing-brand landing-brand--footer" href="/" aria-label="SoulBridge home">
          <span className="landing-brand__symbol"><Heart aria-hidden="true" /></span>
          <span>SoulBridge</span>
        </a>
        <span>Peer support starts with listening.</span>
        <a href="#good-to-know">Support is not a substitute for professional care <ArrowUpRight aria-hidden="true" /></a>
        <span>© {new Date().getFullYear()} SoulBridge</span>
      </footer>
    </main>
  );
}
