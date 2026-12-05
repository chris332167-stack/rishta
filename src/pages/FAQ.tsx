import SEOHead from "@/components/SEOHead";
import PublicInfoLayout from "@/components/PublicInfoLayout";

const items = [
  ["What is Humraaz for?", "Humraaz is for people seeking serious rishta introductions and family-conscious matchmaking."],
  ["How does profile verification work?", "During onboarding, members capture a live selfie for private review. It is separate from profile gallery photos."],
  ["Who can see my photos?", "Gallery visibility and photo-blurring preferences can be managed in profile and privacy settings. Your live verification selfie is for private review, not your public gallery."],
  ["Can my family be involved?", "Yes. You can select a family-managed profile during onboarding, and you can decide when to involve family in conversations."],
  ["Is Humraaz free?", "Humraaz includes a free plan. Optional paid membership plans provide additional features; current options and prices are shown in the app."],
  ["How do I download humraazapp.apk?", "Visit the Android download page and use the official latest APK link. Follow the on-device prompts and allow installs only for the browser you used, then turn that permission off after installation."],
  ["Can I use Humraaz without installing the Android app?", "Yes. Open the web app to sign in or create a profile in your browser."],
];

const FAQ = () => <PublicInfoLayout>
  <SEOHead title="Humraaz FAQ | Rishta, Verification, Privacy & APK" description="Answers about Humraaz serious matchmaking, live selfie verification, family involvement, photo privacy, free and premium plans, and the Android APK." path="/faq" structuredData="faq"/>
  <article className="public-info-article">
    <span className="public-info-eyebrow">HELPFUL ANSWERS</span>
    <h1>Humraaz frequently asked questions</h1>
    <p className="public-info-lede">Quick answers about serious matchmaking, privacy, verification, and the Android app.</p>
    {items.map(([question, answer]) => <section className="public-faq-item" key={question}><h2>{question}</h2><p>{answer}</p></section>)}
    <p>Ready to explore? <a href="/">Open Humraaz on the web</a> or <a href="/download">download the Android app</a>.</p>
  </article>
</PublicInfoLayout>;

export default FAQ;
