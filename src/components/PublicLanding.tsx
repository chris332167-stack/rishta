import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Heart, ShieldCheck, UsersRound } from "lucide-react";

type Props = { onSignUp: () => void; onLogin: () => void };
const faqItems = [
  ["How do I start finding a rishta?", "Create your account, complete your profile and live selfie verification, then explore thoughtful introductions."],
  ["Can my family help manage my profile?", "Yes. During onboarding you can choose a parent, sibling, or guardian-managed profile."],
  ["How are my verification photos protected?", "Live selfies are stored privately for review. Gallery photos are added after signup and can be blurred until you choose to share them."],
];
const PublicLanding = ({ onSignUp, onLogin }: Props) => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  return <main className="public-landing">
    <header className="landing-header">
      <a className="landing-brand" href="/" aria-label="Humraaz home"><span>h</span> Humraaz<span className="landing-period">.</span></a>
      <nav aria-label="Main navigation"><a href="/how-it-works">How it works</a><a href="/safety">Your safety</a><a href="#plans">Plans</a><a href="/faq">FAQ</a><a href="/download">Download app</a></nav>
      <div className="landing-actions"><button className="landing-login" onClick={onLogin}>Log in</button><button className="landing-signup" onClick={onSignUp}>Create your profile <ArrowRight size={15}/></button></div>
    </header>
    <section className="landing-hero">
      <div className="landing-copy"><span className="landing-eyebrow"><Heart size={14}/> MEANINGFUL CONNECTIONS, MADE PERSONAL</span><h1><span className="landing-seo-heading">Humraaz — Serious Rishta &amp; Matchmaking App</span><span aria-hidden="true">A thoughtful start<br/>to your <em>next chapter.</em></span></h1><p>Meet people who share your values, hopes and family vision. A more considered way to find your rishta—at your own pace.</p><div className="landing-cta"><button onClick={onSignUp}>Begin your journey <ArrowRight size={16}/></button><span><ShieldCheck size={15}/> Live selfie verification keeps profiles accountable</span></div><div className="landing-proof"><div><b>01</b><span>Build a profile<br/>that feels like you</span></div><div><b>02</b><span>Explore meaningful<br/>introductions</span></div><div><b>03</b><span>Connect with<br/>confidence</span></div></div></div>
      <div className="landing-visual"><div className="landing-photo-main"><img src="/profiles/female/487791770_18378800071136018_680681810865294498_n.jpg" alt="Humraaz member portrait"/><span className="landing-photo-label"><i/> Thoughtful introductions</span></div><div className="landing-photo-small"><img src="/profiles/female/586658079_18322906465221991_7572369104504532271_n.jpg" alt="Humraaz community portrait"/></div><div className="landing-note"><span><ShieldCheck size={17}/></span><div><b>Safety comes first</b><small>Your selfie is private and reviewed by our team.</small></div></div><div className="landing-orbit"/></div>
    </section>
    <section className="landing-values" id="how-it-works"><div><span className="landing-value-icon"><UsersRound/></span><b>Family-friendly, always</b><p>Choose whether to manage your profile yourself or with a trusted family member.</p></div><div><span className="landing-value-icon"><ShieldCheck/></span><b>Privacy on your terms</b><p>Live selfie verification is private. Gallery photos come later, after signup.</p></div><div><span className="landing-value-icon"><Heart/></span><b>Intentional connections</b><p>Discover thoughtful profiles and start conversations when you feel ready.</p></div></section>
    <section className="landing-plans" id="plans"><div><span className="landing-eyebrow">A PLAN THAT FITS YOUR SEARCH</span><h2>Choose your pace.</h2><p>Start for free, or unlock more ways to connect.</p></div><div className="landing-plan-cards"><article><b>Gold · Weekly</b><strong>PKR 1,000</strong><span>More likes and direct messages</span><button onClick={onSignUp}>Get started <ArrowRight size={14}/></button></article><article><b>Platinum · Monthly</b><strong>PKR 1,500</strong><span>Unlimited messaging and priority features</span><button onClick={onSignUp}>Get started <ArrowRight size={14}/></button></article></div></section>
    <section className="landing-faq" id="faq"><span className="landing-eyebrow">GOOD TO KNOW</span><h2>Questions, answered.</h2>{faqItems.map(([question, answer], index) => <article key={question}><button aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? null : index)}><b>{question}</b><ChevronDown size={16}/></button>{openFaq === index && <p>{answer}</p>}</article>)}</section>
    <footer className="landing-footer" id="safety"><span>© 2025 Humraaz · Meaningful beginnings, made with care.</span><span><Check size={13}/> Adults 18+ · Respectful connections · Your pace</span></footer>
  </main>;
};
export default PublicLanding;
