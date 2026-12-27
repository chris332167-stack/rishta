import SEOHead from "@/components/SEOHead";
import PublicInfoLayout from "@/components/PublicInfoLayout";
import { Link, Navigate, useParams } from "react-router-dom";

const cities: Record<string, { name: string; region: string; intro: string; neighborhoods: string }> = {
  lahore: { name: "Lahore", region: "Pakistan", intro: "Explore serious rishta introductions in Lahore with space to compare values, education, family expectations, and future plans at your own pace.", neighborhoods: "Gulberg, DHA, Johar Town, Model Town, and nearby communities" },
  karachi: { name: "Karachi", region: "Pakistan", intro: "Find thoughtful matchmaking introductions in Karachi and connect around the values, lifestyle, and family goals that matter to you.", neighborhoods: "Clifton, Gulshan-e-Iqbal, PECHS, North Nazimabad, and nearby communities" },
  islamabad: { name: "Islamabad", region: "Pakistan", intro: "Begin a considered rishta search in Islamabad with profile details that help you discuss values, education, career, and family plans.", neighborhoods: "F-6, F-7, G-8, Bahria Town, and the wider Islamabad–Rawalpindi area" },
  riyadh: { name: "Riyadh", region: "Saudi Arabia", intro: "For Pakistani diaspora families in Riyadh, Humraaz offers a place to explore serious introductions while keeping privacy and family involvement in your control.", neighborhoods: "Riyadh and nearby communities across Saudi Arabia" },
  dubai: { name: "Dubai", region: "United Arab Emirates", intro: "Explore serious Pakistani matchmaking introductions in Dubai, with profile and privacy controls designed for people building connections across borders.", neighborhoods: "Dubai, Sharjah, Abu Dhabi, and nearby UAE communities" },
};

const cityFaqs = [
  { question: "Can I search by city?", answer: "Location is included in profile details and can help start a conversation about distance and plans. Availability depends on members who currently share their profiles." },
  { question: "Is my verification selfie public?", answer: "No. Live selfies are submitted for private review and are separate from gallery photos." },
  { question: "Can my family be involved?", answer: "Yes. You choose whether a trusted family member helps manage your profile and when family joins a conversation." },
];

const CityMatchmaking = () => {
  const { city = "" } = useParams();
  const details = cities[city.toLowerCase()];
  if (!details) return <Navigate to="/" replace />;
  const title = `Rishta & Matchmaking in ${details.name} | Humraaz`;
  const description = `Explore serious Pakistani rishta introductions in ${details.name}, ${details.region}. Humraaz supports thoughtful profiles, private selfie review, photo privacy controls, and family-conscious connections.`;
  return <PublicInfoLayout>
    <SEOHead title={title} description={description} path={`/matchmaking/${city.toLowerCase()}`} structuredData="faq" faqItems={cityFaqs}/>
    <article className="public-info-article">
      <span className="public-info-eyebrow">THOUGHTFUL INTRODUCTIONS · {details.name.toUpperCase()}</span>
      <h1>Serious rishta matchmaking in {details.name}</h1>
      <p className="public-info-lede">{details.intro}</p>
      <section><h2>Introductions shaped around what matters</h2><p>Share your background, values, education, work, and marriage goals in your own profile. Explore introductions with family and long-term compatibility in mind, then start a respectful conversation when you feel ready.</p></section>
      <section><h2>For {details.name} and nearby communities</h2><p>Members may be based around {details.neighborhoods}. Location is one part of a conversation—not a promise of availability or a guarantee of a match. Discuss distance, relocation, and family expectations directly and respectfully.</p></section>
      <section><h2>Privacy and verification come first</h2><p>Humraaz uses live selfie capture for private identity review; it is separate from gallery photos. Members can manage profile discovery and photo-blurring preferences. Verification is a helpful safety signal, not a guarantee of another person’s identity or intentions.</p></section>
      <section><h2>How to start</h2><p>Create a profile, add the details you are comfortable sharing, and explore introductions at your own pace. You can choose when and how to involve family or a trusted person.</p><Link className="public-info-cta" to="/?signup=1">Create your Humraaz profile</Link></section>
      <section><h2>Frequently asked questions</h2>{cityFaqs.map(({ question, answer }) => <div key={question}><h3>{question}</h3><p>{answer}</p></div>)}</section>
      <section><h2>Explore more</h2><p><Link to="/how-it-works">How Humraaz works</Link> · <Link to="/safety">Safety and privacy</Link> · <Link to="/faq">Frequently asked questions</Link></p><p>{Object.values(cities).filter((item) => item.name !== details.name).map((item) => <span key={item.name}><Link to={`/matchmaking/${item.name.toLowerCase()}`}>{item.name} matchmaking</Link> · </span>)}</p></section>
    </article>
  </PublicInfoLayout>;
};

export default CityMatchmaking;
