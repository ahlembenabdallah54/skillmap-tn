// The Skillverse: which image and which colour represent the real data.
// Nothing here decides the content of a roadmap, it only chooses how it is drawn.
import planetData from "./assets/planet-data.webp";
import planetSoftware from "./assets/planet-software.webp";
import planetCloud from "./assets/planet-cloud.webp";
import planetEmbedded from "./assets/planet-embedded.webp";
import planetNetwork from "./assets/planet-network.webp";
import islandProgramming from "./assets/island-programming.webp";
import islandData from "./assets/island-data.webp";
import islandAi from "./assets/island-ai.webp";
import islandDatabases from "./assets/island-databases.webp";
import islandWeb from "./assets/island-web.webp";
import islandCloud from "./assets/island-cloud.webp";
import islandSecurity from "./assets/island-security.webp";
import islandEmbedded from "./assets/island-embedded.webp";
import islandCareer from "./assets/island-career.webp";
import cityDay from "./assets/city-day.webp";
import cityNight from "./assets/city-night.webp";

export const cityOf = (theme) => (theme === "dark" ? cityNight : cityDay);

// ------------------------------------------------------------------ galaxy: one planet per job field
const PLANETS = {
  "Software Development": { image: planetSoftware, key: "software" },
  "Data & BI": { image: planetData, key: "data" },
  "Cloud / DevOps / Cybersecurity": { image: planetCloud, key: "cloud" },
  "Embedded & IoT": { image: planetEmbedded, key: "embedded" },
  "Systems & Networks": { image: planetNetwork, key: "network" },
};
export const FIELD_ORDER = Object.keys(PLANETS);
export const planetOf = (field) => (PLANETS[field] ?? PLANETS["Data & BI"]).image;
export const colourOf = (field) => (PLANETS[field] ? `var(--field-${PLANETS[field].key})` : "var(--accent)");

// ------------------------------------------------------------------ islands: one per type of skill
const ISLANDS = {
  programming: { name: "Programming Island", image: islandProgramming },
  data: { name: "Data Island", image: islandData },
  ai: { name: "AI Island", image: islandAi },
  databases: { name: "Database Island", image: islandDatabases },
  web: { name: "Web Island", image: islandWeb },
  cloud: { name: "Cloud Island", image: islandCloud },
  security: { name: "Security Island", image: islandSecurity },
  embedded: { name: "Embedded Island", image: islandEmbedded },
  career: { name: "Career Island", image: islandCareer },
};

// Types of the skill dictionary (src/nlp/skills_taxonomy.json). Any other type goes to Career Island.
const TYPE_TO_ISLAND = {
  "Langage": "programming",
  "Data & BI": "data",
  "Bureautique": "data",
  "ML & IA": "ai",
  "Base de données": "databases",
  "Web & Mobile": "web",
  "DevOps & Cloud": "cloud",
  "Sécurité & Réseaux": "security",
  "Embarqué & IoT": "embedded",
};

export function islandKey(skill, types) {
  if (skill === "SQL") return "databases";        // a language in the dictionary, but learned with databases
  return TYPE_TO_ISLAND[types[skill]] ?? "career";
}
export const islandOf = (skill, types) => ISLANDS[islandKey(skill, types)];

// ------------------------------------------------------------------ icons (components/Icon.jsx)
const SKILL_ICONS = { programming: "code", data: "chart", ai: "brain", databases: "database", web: "web", cloud: "cloud", security: "admin", embedded: "chip", career: "offers" };
export const skillIcon = (skill, types) => SKILL_ICONS[islandKey(skill, types)];
const ROLE_ICONS = {
  "Data Analyst": "analyst", "Data Scientist": "scientist", "Data Engineer": "database", "Machine Learning Engineer": "brain", "Software Developer": "code",
  "Mobile Developer": "phone", "Cybersecurity Analyst": "admin", "DevOps / Cloud Engineer": "devops", "Network & Systems Engineer": "network", "Embedded & IoT Engineer": "chip",
};
export const roleIcon = (role) => ROLE_ICONS[role] ?? "offers";
