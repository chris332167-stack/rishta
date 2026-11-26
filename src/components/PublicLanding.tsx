import { ArrowRight, Check, Heart, ShieldCheck, UsersRound } from "lucide-react";

type Props = { onSignUp: () => void; onLogin: () => void };

const PublicLanding = ({ onSignUp, onLogin }: Props) => (
  <main className="public-landing">
    <header className="landing-header">
      <a className="landing-brand" href="/" aria-label="EasyRishta home"><span>r</span> EasyRishta<span className="landing-period">.</span></a>
      <nav><a href="#how-it-works">How it works</a><a href="#safety">Your safety</a></nav>
      <div className="landing-actions"><button className="landing-login" onClick={onLogin}>Log in</button><button className="landing-signup" onClick={onSignUp}>Create your profile <ArrowRight size={15}/></button></div>
    </header>
    <section className="landing-hero">
      <div className="landing-copy"><span className="landing-eyebrow"><Heart size={14}/> MEANINGFUL CONNECTIONS, MADE PERSONAL</span><h1>A thoughtful start<br/>to your <em>next chapter.</em></h1><p>Meet people who share your values, hopes and family vision. A more considered way to find your rishta—at your own pace.</p><div className="landing-cta"><button onClick={onSignUp}>Begin your journey <ArrowRight size={16}/></button><span><ShieldCheck size={15}/> Live selfie verification keeps profiles accountable</span></div><div className="landing-proof"><div><b>01</b><span>Build a profile<br/>that feels like you</span></div><div><b>02</b><span>Explore meaningful<br/>introductions</span></div><div><b>03</b><span>Connect with<br/>confidence</span></div></div></div>
      <div className="landing-visual"><div className="landing-photo-main"><img src="/profiles/female/487773769_18378800044136018_6989319884824323123_n.jpg" alt="Member portrait"/><span className="landing-photo-label"><i/> Thoughtful introductions</span></div><div className="landing-photo-small"><img src="/profiles/female/586658079_18322906465221991_7572369104504532271_n.jpg" alt="Member portrait"/></div><div className="landing-note"><span><ShieldCheck size={17}/></span><div><b>Safety comes first</b><small>Your selfie is private and reviewed by our team.</small></div></div><div className="landing-orbit"/></div>
    </section>
    <section className="landing-values" id="how-it-works"><div><span className="landing-value-icon"><UsersRound/></span><b>Family-friendly, always</b><p>Choose whether to manage your profile yourself or with a trusted family member.</p></div><div><span className="landing-value-icon"><ShieldCheck/></span><b>Privacy on your terms</b><p>Live selfie verification is private. Gallery photos come later, after signup.</p></div><div><span className="landing-value-icon"><Heart/></span><b>Intentional connections</b><p>Discover thoughtful profiles and start conversations when you feel ready.</p></div></section>
    <footer className="landing-footer" id="safety"><span>© 2025 EasyRishta · Meaningful beginnings, made with care.</span><span><Check size={13}/> Adults 18+ · Respectful connections · Your pace</span></footer>
  </main>
);

export default PublicLanding;
