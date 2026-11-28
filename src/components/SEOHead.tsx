import { useEffect } from "react";

type SEOHeadProps = { title?: string; description?: string; path?: string };
const defaultTitle = "Humraaz — Pakistani Rishta & Muslim Matrimony";
const defaultDescription = "Humraaz is a thoughtful Pakistani rishta and Muslim matrimony community for Lahore, Karachi, Islamabad and the diaspora. Discover profiles, start respectful conversations and keep your privacy in your hands.";
const siteUrl = "https://humraazapp.com";
const faqs = [
  { "@type": "Question", name: "How do I find a compatible rishta in Pakistan?", acceptedAnswer: { "@type": "Answer", text: "Create a clear profile with your values, city, education and partner preferences, then explore verified profiles and begin a respectful conversation." } },
  { "@type": "Question", name: "How can families be involved in the rishta process?", acceptedAnswer: { "@type": "Answer", text: "Ask whether family involvement is welcome and share family details only with consent. Members can choose family-managed profiles." } },
  { "@type": "Question", name: "How can I stay safe on a Pakistani matrimonial site?", acceptedAnswer: { "@type": "Answer", text: "Keep early conversations on-platform, never send money or identity documents, meet in a public place and involve a trusted person when appropriate." } },
  { "@type": "Question", name: "Does Humraaz support Pakistani diaspora members?", acceptedAnswer: { "@type": "Answer", text: "The Humraaz catalog includes Pakistani diaspora profiles across the United Kingdom, UAE, USA, Canada and Saudi Arabia." } },
];
const schemas = [
  { "@context": "https://schema.org", "@type": "WebApplication", name: "Humraaz", applicationCategory: "LifestyleApplication", operatingSystem: "Web", description: defaultDescription, offers: { "@type": "Offer", price: "0", priceCurrency: "PKR" } },
  { "@context": "https://schema.org", "@type": "Organization", name: "Humraaz", url: siteUrl, email: "contact@humraazapp.com", description: defaultDescription },
  { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs },
];
const setMeta = (name: string, content: string, property = false) => {
  const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
  let meta = document.head.querySelector<HTMLMetaElement>(selector);
  if (!meta) { meta = document.createElement("meta"); if (property) meta.setAttribute("property", name); else meta.name = name; document.head.appendChild(meta); }
  meta.content = content;
};
const SEOHead = ({ title = defaultTitle, description = defaultDescription, path = "/" }: SEOHeadProps) => {
  useEffect(() => {
    document.title = title; setMeta("description", description); setMeta("keywords", "Humraaz, Pakistani Rishta, Muslim Matrimony Pakistan, Lahore Rishta, Karachi Rishta, Islamabad Rishta, Pakistani marriage, family matchmaking");
    setMeta("og:title", title, true); setMeta("og:description", description, true); setMeta("og:type", "website", true); setMeta("og:url", `${siteUrl}${path}`, true); setMeta("twitter:card", "summary_large_image"); setMeta("twitter:title", title); setMeta("twitter:description", description);
    const script = document.createElement("script"); script.type = "application/ld+json"; script.dataset.humraazSchema = "true"; script.textContent = JSON.stringify(schemas); document.head.querySelectorAll("script[data-humraaz-schema]").forEach((node) => node.remove()); document.head.appendChild(script);
  }, [title, description, path]);
  return null;
};
export default SEOHead;
