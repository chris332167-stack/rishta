import { useEffect } from "react";

type SEOHeadProps = {
  title?: string;
  description?: string;
  path?: string;
  structuredData?: "software" | "faq" | "none";
};

const defaultTitle = "Humraaz — Serious Rishta & Matchmaking App";
const defaultDescription = "Find serious rishta introductions with Humraaz, a Pakistani matchmaking app designed around profile verification, privacy, and family-conscious connections.";
const siteUrl = "https://www.humraazapp.com";
const softwareApplication = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Humraaz",
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Android, Web",
  description: defaultDescription,
  url: siteUrl,
  downloadUrl: "https://github.com/chris332167-stack/humraaz-flutter/releases/latest/download/humraaz.apk",
  offers: { "@type": "Offer", price: "0", priceCurrency: "PKR" },
};
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Humraaz",
  url: siteUrl,
  email: "contact@humraazapp.com",
  description: defaultDescription,
};
const faqStructuredData = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    { question: "What is Humraaz for?", answer: "Humraaz is for people seeking serious rishta introductions and family-conscious matchmaking." },
    { question: "How does profile verification work?", answer: "During onboarding, members capture a live selfie for private review. It is separate from profile gallery photos." },
    { question: "Who can see my photos?", answer: "Gallery visibility and photo-blurring preferences can be managed in profile and privacy settings. Your live verification selfie is for private review, not your public gallery." },
    { question: "Can my family be involved?", answer: "Yes. You can select a family-managed profile during onboarding, and you can decide when to involve family in conversations." },
    { question: "Is Humraaz free?", answer: "Humraaz includes a free plan. Optional paid membership plans provide additional features; current options and prices are shown in the app." },
    { question: "How do I download humraazapp.apk?", answer: "Visit the Android download page and use the official latest APK link. Follow the on-device prompts and allow installs only for the browser you used, then turn that permission off after installation." },
    { question: "Can I use Humraaz without installing the Android app?", answer: "Yes. Open the web app to sign in or create a profile in your browser." },
  ].map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};

const setMeta = (name: string, content: string, property = false) => {
  const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
  let meta = document.head.querySelector<HTMLMetaElement>(selector);
  if (!meta) {
    meta = document.createElement("meta");
    if (property) meta.setAttribute("property", name);
    else meta.name = name;
    document.head.appendChild(meta);
  }
  meta.content = content;
};

const SEOHead = ({ title = defaultTitle, description = defaultDescription, path = "/", structuredData = "software" }: SEOHeadProps) => {
  useEffect(() => {
    const canonicalUrl = `${siteUrl}${path}`;
    document.title = title;
    setMeta("description", description);
    setMeta("og:title", title, true);
    setMeta("og:description", description, true);
    setMeta("og:type", "website", true);
    setMeta("og:url", canonicalUrl, true);
    setMeta("og:site_name", "Humraaz", true);
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", title);
    setMeta("twitter:description", description);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    document.head.querySelectorAll("script[data-humraaz-schema]").forEach((node) => node.remove());
    const schemas = structuredData === "software"
      ? [softwareApplication, organization]
      : structuredData === "faq"
        ? [faqStructuredData]
        : [];
    if (schemas.length) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.dataset.humraazSchema = "true";
      script.textContent = JSON.stringify(schemas);
      document.head.appendChild(script);
    }
  }, [title, description, path, structuredData]);

  return null;
};

export default SEOHead;
