export type PakistaniProfile = {
  id: number; name: string; gender: "Male" | "Female"; age: number; city: string; country: string;
  education: string; profession: string; sect: string; caste: string; familyType: string;
  fatherOccupation: string; motherOccupation: string; siblings: number; height: string;
  maritalStatus: string; about: string; tags: string[]; photo: string; photos: string[]; verified: boolean;
  relocation: string; lookingFor: string;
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
const femalePortraits = Array.from({ length: 10 }, (_, index) => `/profiles/female/female-${String(index + 1).padStart(2, "0")}.jpg`);
const malePortraits = ["photo-1500648767791-00dcc994a43e", "photo-1506794778202-cad84cf45f1d", "photo-1507003211169-0a1dd7228f2d", "photo-1504593811423-6dd665756598", "photo-1535713875002-d1d0cf377fde", "photo-1506277886164-e25aa3f4ef7f", "photo-1501196354995-cbb51c65aaea", "photo-1501196354995-cbb51c65aaea"];
const portraitUrl = (id: string, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=88&crop=faces`;
const profilePortrait = (gender: "Male" | "Female", index: number) => gender === "Female" ? femalePortraits[index % femalePortraits.length] : portraitUrl(malePortraits[index % malePortraits.length]);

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
    photo: profilePortrait(gender, gender === "Female" ? Math.floor(i / 2) * 3 : Math.floor(i / 2)),
    photos: Array.from({ length: 4 }, (_, slide) => profilePortrait(gender, gender === "Female" ? (Math.floor(i / 2) * 3 + slide * 3) % femalePortraits.length : Math.floor(i / 2) + slide * 3)),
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
