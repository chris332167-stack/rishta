import SEOHead from "@/components/SEOHead";
import PublicInfoLayout from "@/components/PublicInfoLayout";

const Safety = () => <PublicInfoLayout>
  <SEOHead title="Safety & Privacy at Humraaz" description="Read how Humraaz handles live selfie verification, profile photo privacy, moderation, and member reporting for serious matchmaking." path="/safety" structuredData="none"/>
  <article className="public-info-article">
    <span className="public-info-eyebrow">YOUR COMFORT MATTERS</span>
    <h1>Safety and privacy at Humraaz</h1>
    <p className="public-info-lede">A safer introduction starts with clear boundaries, thoughtful controls, and respectful choices.</p>
    <section><h2>Private live selfie verification</h2><p>Profile creation includes live camera selfie verification for private identity review. The selfie is not a profile gallery photo and is not intended for public display.</p></section>
    <section><h2>Photo privacy controls</h2><p>Manage profile discovery and gallery visibility through your profile settings. Photo-blurring controls let you choose how your gallery appears to other members. Review your choices before sharing personal information.</p></section>
    <section><h2>Moderation and account review</h2><p>Verification submissions and member reports can be reviewed by the Humraaz team. Verification is one safety signal, not a guarantee of another person’s identity or intentions.</p></section>
    <section><h2>Report or block a member</h2><p>If a conversation or profile makes you uncomfortable, use the available report or block controls in the app. Keep early conversations on-platform, never send money or identity documents, and tell someone you trust if you feel pressured.</p></section>
    <section><h2>Need help?</h2><p>Contact the Humraaz team at <a href="mailto:contact@humraazapp.com">contact@humraazapp.com</a> for safety or account concerns.</p></section>
  </article>
</PublicInfoLayout>;

export default Safety;
