import SEOHead from "@/components/SEOHead";
import PublicInfoLayout from "@/components/PublicInfoLayout";

const HowItWorks = () => <PublicInfoLayout>
  <SEOHead title="How Humraaz Works | Serious Rishta Matchmaking" description="Learn how to create a Humraaz profile, complete live selfie verification during onboarding, manage privacy, and explore serious rishta introductions." path="/how-it-works" structuredData="none"/>
  <article className="public-info-article">
    <span className="public-info-eyebrow">A CONSIDERED WAY TO MEET</span>
    <h1>How Humraaz works</h1>
    <p className="public-info-lede">A clear, step-by-step path to thoughtful introductions and serious matchmaking.</p>
    <section><h2>1. Create your profile</h2><p>Start with your account and share the details that help others understand your values, location, education, work, and what you hope to find. You can create and manage your profile yourself, or choose a family-managed option during onboarding.</p></section>
    <section><h2>2. Verify your identity during onboarding</h2><p>New members are guided through a live selfie capture as part of profile creation. The selfie is submitted privately for review and is separate from the profile photos you choose to share. Gallery uploads cannot replace the live verification selfie.</p></section>
    <section><h2>3. Set your privacy preferences</h2><p>Manage profile discovery and gallery-photo visibility in your profile and privacy settings. You can choose whether photos are blurred and update your preferences as your needs change.</p></section>
    <section><h2>4. Explore serious introductions</h2><p>Browse profiles with family, values, and long-term compatibility in mind. When you are ready, express interest or begin a respectful conversation. Take your time and involve family or a trusted person when you choose.</p></section>
    <a className="public-info-cta" href="/">Start with the Humraaz web app</a>
  </article>
</PublicInfoLayout>;

export default HowItWorks;
