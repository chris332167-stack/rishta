export type PakistaniProfile = {
  id: number; name: string; gender: "Male" | "Female"; age: number; city: string; country: string;
  education: string; profession: string; sect: string; caste: string; familyType: string;
  fatherOccupation: string; motherOccupation: string; siblings: number; height: string;
  maritalStatus: string; about: string; tags: string[]; photo: string; photos: string[]; verified: boolean;
  relocation: string; lookingFor: string; supabaseMemberId?: string; photoBlurred?: boolean; voiceIntro?: string;
};

const cities = ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Sialkot", "Gujranwala", "Quetta", "London", "Dubai", "New York", "Toronto", "Riyadh"];
const countries = ["Pakistan", "Pakistan", "Pakistan", "Pakistan", "Pakistan", "Pakistan", "Pakistan", "Pakistan", "Pakistan", "Pakistan", "United Kingdom", "UAE", "USA", "Canada", "Saudi Arabia"];
const femaleNames = ["Ayesha", "Maham", "Zara", "Hania", "Noor", "Fatima", "Areeba", "Sana", "Maryam", "Iqra", "Laiba", "Amna", "Mehwish", "Sahar", "Eman", "Dua", "Minal", "Anum", "Nimra", "Sadia", "Hira", "Kinza", "Mahnoor", "Alina", "Rabia"];
const maleNames = ["Ahmed", "Hamza", "Usman", "Bilal", "Zain", "Hassan", "Ali", "Saad", "Adeel", "Taha", "Omar", "Fahad", "Daniyal", "Talha", "Farhan", "Imran", "Kashif", "Shahzaib", "Arsalan", "Asad", "Rayan", "Muneeb", "Sameer", "Rizwan", "Ibrahim"];
const surnames = ["Khan", "Malik", "Sheikh", "Syed", "Rajput", "Jutt", "Arain", "Butt", "Qureshi", "Chaudhry", "Ahmed", "Baloch", "Pathan", "Mughal", "Mirza", "Abbasi", "Siddiqui", "Gill", "Rana", "Shah"];
const schools = ["LUMS", "NUST", "FAST-NUCES", "UET Lahore", "COMSATS", "King Edward Medical University", "Aga Khan University", "Punjab University", "GIKI", "IBA Karachi", "Quaid-i-Azam University", "NED University", "University of Peshawar", "Bahria University", "University of Toronto"];
const jobs = ["Software Engineer", "Doctor", "CSS Officer", "Chartered Accountant", "Business Owner", "Lecturer", "Architect", "Product Designer", "Civil Engineer", "Pharmacist", "Marketing Manager", "Banker", "Consultant", "Entrepreneur", "Research Scientist", "Dentist", "HR Manager", "Lawyer", "Teacher", "Data Analyst"];
const sects = ["Sunni", "Sunni", "Sunni", "Shia", "Sunni (Barelvi)", "Sunni (Deobandi)", "Ismaili"];
const fatherJobs = ["Business owner", "Retired civil servant", "Doctor", "Engineer", "Bank manager", "Professor", "Overseas professional", "Government officer"];
const motherJobs = ["Homemaker", "Teacher", "Doctor", "Entrepreneur", "Retired lecturer", "Banker"];
const intros = ["Family means a great deal to me, and I believe a good marriage is built on kindness, faith and honest conversation.", "I enjoy exploring new places, sharing a good meal and spending time with family. Hoping to meet someone warm and grounded.", "Career-focused but always making time for the people I love. I value mutual respect, thoughtful communication and a good sense of humour.", "A calm, curious person who loves books, chai and meaningful conversations. Looking for a partner to build a life with as a team.", "I appreciate a balance of tradition and independence, and hope to find someone who shares those values."];
const femaleFiles = [
  "366203546_17990394218482529_4801030998681433521_n.jpg", "366288991_17990394248482529_2727016423412487754_n.jpg", "366343069_17990394227482529_1492206710624259552_n.jpg",
  "485429304_18324725155161905_3521163144476062768_n.jpg", "485608428_18324725146161905_8537157264009159224_n.jpg", "485934048_18324725137161905_1148501567856918918_n.jpg",
  "487773769_18378800044136018_6989319884824323123_n.jpg", "487791770_18378800071136018_680681810865294498_n.jpg", "487856637_18378799996136018_8789757427106801825_n.jpg", "487914556_18378800014136018_4963321786322865356_n.jpg",
  "491438149_18089707072607110_9128666824400188195_n.jpg", "544983695_18281365600274150_6250918062599570435_n.jpg", "545076916_18281365537274150_6840769829259061618_n.jpg", "546655986_18281365570274150_7581796536690076850_n.jpg", "546684267_18281365582274150_2076797758525039903_n.jpg",
  "571105289_18029491244742290_3853169342478520704_n.jpg", "572645427_18029491262742290_621800871767149927_n.jpg", "573675482_18029491253742290_5912744960989846489_n.jpg", "586658079_18322906465221991_7572369104504532271_n.jpg", "586808917_18322906423221991_4518545415955689380_n.jpg", "587304590_18322906450221991_2436894027212104029_n.jpg", "587355774_18322906474221991_7518423916518954536_n.jpg",
  "649246133_18073546928169310_8707011300183305861_n.jpg", "649641368_18110128990826617_779797243720472872_n.jpg", "651713123_18095973785003924_7059105222251940523_n.jpg", "652801159_18152443324454453_2888565347060877771_n.jpg", "655057252_18449659951107392_5089933387586320720_n.jpg", "655080802_18087271858969561_7505365328652762882_n.jpg", "655252500_18449659942107392_8061324774751793695_n.jpg", "655437632_18449659921107392_1385289274642083169_n.jpg", "655959543_18052308779713526_3270559989142690078_n.jpg", "656007446_18449659930107392_2333839924333801179_n.jpg", "656275602_18107757313797760_2140071616304329132_n.jpg", "656545635_18449659972107392_1562929117405247274_n.jpg", "661235569_18549317062064622_1918555566181002546_n.jpg", "717699699_18092207036135455_1800812147005956100_n.jpg", "718221887_18092207012135455_456889048635964171_n.jpg", "718379004_18092207021135455_5588292077835171329_n.jpg", "730515868_18470063359099022_2905703837094105670_n.jpg", "730713409_18470063350099022_725726551023651938_n.jpg", "740594052_4159478637517064_6581406301336862784_n.jpg", "741415975_4159478667517061_5555495897803671015_n.jpg", "741888692_4159478694183725_5101316194915473619_n.jpg", "835950492_18099343112652483_3337399721792591492_n.jpg", "836982547_18099343139652483_3047549669237841479_n.jpg", "837738211_18382621879235492_5418856082602743585_n.jpg", "838578846_18382621909235492_5427735329274265935_n.jpg", "838628687_18382621813235492_3277698373718780695_n.jpg", "839663434_18382621960235492_6595905519432774597_n.jpg", "female-01.jpg", "female-02.jpg", "female-03.jpg", "female-04.jpg", "female-05.jpg", "female-06.jpg", "female-07.jpg", "female-08.jpg", "female-09.jpg", "female-10.jpg",
];
const femaleGroupsByPerson = new Map<string, string[]>();
for (const file of femaleFiles) {
  const postId = file.match(/^\d+_(\d+)_/)?.[1];
  const prefix = postId?.slice(0, 9);
  const person = prefix === "183787999" ? "183788000" : prefix === "182813655" ? "182813656" : prefix || file;
  const group = femaleGroupsByPerson.get(person) || [];
  group.push(`/profiles/female/${file}`);
  femaleGroupsByPerson.set(person, group);
}
const femaleGroups = Array.from(femaleGroupsByPerson.values());
const femalePortraits = femaleGroups.map((group) => group[0]);
const femaleGallery = (index: number) => femaleGroups[index] || [portraitUrl("photo-1534528741775-53994a69daeb")];
const malePortraits = ["photo-1500648767791-00dcc994a43e", "photo-1506794778202-cad84cf45f1d", "photo-1507003211169-0a1dd7228f2d", "photo-1504593811423-6dd665756598", "photo-1535713875002-d1d0cf377fde", "photo-1506277886164-e25aa3f4ef7f", "photo-1501196354995-cbb51c65aaea", "photo-1501196354995-cbb51c65aaea"];
const portraitUrl = (id: string, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=88&crop=faces`;
const profilePortrait = (gender: "Male" | "Female", index: number) => gender === "Female" ? femaleGallery(index)[0] : portraitUrl(malePortraits[index % malePortraits.length]);

export const pakistaniProfiles: PakistaniProfile[] = Array.from({ length: 500 }, (_, i) => {
  const gender = i % 2 === 0 ? "Female" : "Male";
  const cityIndex = (i * 7 + Math.floor(i / 15)) % cities.length;
  const nameList = gender === "Female" ? femaleNames : maleNames;
  const name = nameList[Math.floor(i / 2) % nameList.length];
  const surname = surnames[(i * 3 + Math.floor(i / 7)) % surnames.length];
  return {
    id: i + 1, name: `${name} ${surname}`, gender, age: 21 + ((i * 13 + Math.floor(i / 9)) % 22),
    city: cities[cityIndex], country: countries[cityIndex], education: schools[(i * 5 + 2) % schools.length],
    profession: jobs[(i * 11 + 1) % jobs.length], sect: sects[(i * 3 + 1) % sects.length],
    caste: surnames[(i * 7 + 4) % surnames.length], familyType: i % 3 === 0 ? "Joint family" : "Nuclear family",
    fatherOccupation: fatherJobs[(i * 2) % fatherJobs.length], motherOccupation: motherJobs[(i * 5) % motherJobs.length],
    siblings: i % 5, height: `${5 + Math.floor((i % 8) / 12)}'${3 + (i * 7) % 10}\"`,
    maritalStatus: i % 31 === 0 ? "Divorced" : i % 97 === 0 ? "Widowed" : "Never married",
    about: intros[(i * 3) % intros.length], tags: ["Family-oriented", i % 2 ? "Career-minded" : "Faith & values", ["Travel", "Reading", "Cooking", "Outdoors", "Community"][i % 5]],
    photo: profilePortrait(gender, gender === "Female" ? Math.floor(i / 2) : Math.floor(i / 2)),
    photos: gender === "Female" ? femaleGallery(Math.floor(i / 2)) : Array.from({ length: 4 }, (_, slide) => profilePortrait(gender, Math.floor(i / 2) + slide * 3)),
    verified: i % 4 !== 0, relocation: i % 3 === 0 ? "Open to relocation" : "Prefer to stay local",
    lookingFor: i % 2 ? "Kind, family-oriented and communicative" : "Thoughtful, grounded and values-led",
  };
});

export const cityOptions = cities;
export const educationOptions = schools;
export const professionOptions = jobs;
export const surnameOptions = surnames;
export const sectOptions = sects;
export const profileAvatarOptions = [...femalePortraits, ...malePortraits.map((id) => portraitUrl(id))];
export const makeDemoProfile = (id: number): PakistaniProfile => ({ ...pakistaniProfiles[(id - 1) % pakistaniProfiles.length], id });
export default pakistaniProfiles;
