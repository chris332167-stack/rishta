import { supabase } from "@/integrations/supabase/client";
import type { PakistaniProfile } from "@/data/pakistaniProfiles";

type ChatTurn = { role: "user" | "assistant"; content: string };

export const requestHumraazReply = async (profile: PakistaniProfile, messages: ChatTurn[]) => {
  const { data, error } = await supabase.functions.invoke("humraaz-chat", {
    body: {
      profile: {
        name: profile.name,
        gender: profile.gender.toLowerCase(),
        age: profile.age,
        city: profile.city,
        education: profile.education,
        profession: profile.profession,
        sect: profile.sect,
        family_type: profile.familyType,
        bio: profile.about,
      },
      messages: messages.slice(-10),
    },
  });
  if (error) throw error;
  if (typeof data?.reply !== "string" || !data.reply.trim()) throw new Error("Chat reply unavailable.");
  return data.reply.trim();
};

export const fallbackHumraazReply = (profile: PakistaniProfile, message: string) => {
  const female = profile.gender === "Female";
  const verbs = female ? { live: "rehti", feel: "karti", want: "chahti", like: "pasand karti" } : { live: "rehta", feel: "karta", want: "chahta", like: "pasand karta" };
  const q = message.toLowerCase();
  if (/family|parents|guardian|wali/.test(q)) return `Mere liye family ki rai aur razamandi bohat important hai. Main chahta/chahti hoon ke hum pehle achi tarah baat karein, phir munasib waqt par families ko involve karein. Aap kya sochte hain?`.replace("chahta/chahti", verbs.want);
  if (/city|where|relocat|shehar|lahore|karachi|islamabad/.test(q)) return `Main ${profile.city} mein ${verbs.live} hoon, aur relocation par open conversation kar sakte hain. Aap kis shehar mein settle hona prefer karte hain?`;
  if (/education|work|job|career|kaam|profession/.test(q)) return `Maine ${profile.education} ki hai aur ${profile.profession} ke taur par kaam ${verbs.feel} hoon. Aap apne career aur future plans ke baare mein batayein?`;
  if (/hobby|weekend|interest|pasand|free time/.test(q)) return `Free time mein family ke saath waqt aur new places explore karna ${verbs.like} hoon. Aapko weekends par kya karna pasand hai?`;
  if (/salaam|assalam|hello|hi/.test(q)) return `Wa Alaikum Assalam! Main ${profile.city} se hoon aur ${profile.familyType.toLowerCase()} family se belong karta/karti hoon. Aapka din kaisa ja raha hai?`.replace("karta/karti", female ? "karti" : "karta");
  if (/marriage|shaadi|rishta|partner|relationship/.test(q)) return `Mere liye trust, respect aur clear communication zaroori hain. Main ${profile.lookingFor || "ek sincere aur family-oriented partner"} dhoond ${verbs.want} hoon. Aapke liye sab se important quality kya hai?`;
  return `Aapki baat samajh aayi. Mere liye honesty aur family values bohat matter karti hain. Aap apne future partner mein kis quality ko sab se zyada value karte hain?`;
};
