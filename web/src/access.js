// Who may open which page. The server checks the rights again for each request (src/api).
export const PAGES = ["home", "radar", "scanner", "map", "journey", "account", "faculty", "admin", "login", "register"];
const ROLES = { scanner: ["student", "admin"], journey: ["student"], account: ["student", "faculty", "admin"], faculty: ["faculty"], admin: ["admin"] };

export const isPrivate = (page) => page in ROLES;
export const mayOpen = (page, user) => !isPrivate(page) || Boolean(user && ROLES[page].includes(user.role));
export const homeOf = (role) => ({ student: "journey", faculty: "faculty", admin: "admin" }[role] ?? "home");

/** Page to open after the login. Only a page of this list is accepted, never an address from outside. */
export function destinationOf(user, wanted) {
  const known = PAGES.includes(wanted) && !["login", "register", "home"].includes(wanted);
  return known && mayOpen(wanted, user) ? wanted : homeOf(user.role);
}

/** What the prompt says to a visitor, for each private page. */
export const PROMPTS = {
  scanner: { icon: "scan", title: "Unlock Skill Scanner",
    text: "Discover your strengths, identify missing skills and get personalized career recommendations.",
    benefits: ["Analyze your current skills", "Discover your skill gaps", "Get personalized career recommendations"] },
  journey: { icon: "journal", title: "Open My Journey",
    text: "Keep your routes in one place and see how far you are from your destination.",
    benefits: ["Save the routes you approve", "Mark the skills you learned", "Earn achievements for real progress"] },
  faculty: { icon: "faculty", title: "Open My Courses",
    text: "This page is for faculty members. An administrator creates the account.",
    benefits: ["See what internship offers ask for", "Compare it with your courses", "See what students want to learn, without names"], staff: true },
  admin: { icon: "admin", title: "Open Administration", text: "This page is for the project team.",
    benefits: ["Manage the accounts", "Check the data and the model", "Follow the actions of the agents"], staff: true },
  account: { icon: "user", title: "Open your profile", text: "Log in to see your profile and change your password.",
    benefits: ["Change your password", "Manage your data", "Delete your account at any time"] },
};

// The application registers here how it answers when a visitor chooses a private page
let guard = null;
export const setGuard = (answer) => { guard = answer; };
export const pageOf = (hash) => hash.replace(/^#/, "").split("/")[0];

/** Go to a page from the code, with the same check as a link. */
export function openPage(target) {
  if (!guard?.(pageOf(target))) window.location.hash = target;
}
