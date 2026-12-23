// Progress and achievements, calculated from the routes saved by the student.
import { islandKey } from "./world.js";

export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
export const withArticle = (role) => `${/^[AEIOU]/.test(role) ? "an" : "a"} ${role}`;
export const weeksOf = (step) => (step.start_week === step.end_week
  ? `Week ${step.start_week}` : `Weeks ${step.start_week} to ${step.end_week}`);

/** State of a route. The progress is counted in study hours, so a long skill weighs more. */
export function progressOf(roadmap, learned, hoursPerWeek) {
  const isLearned = (step) => learned.includes(step.skill);
  const hours = (steps) => steps.reduce((sum, step) => sum + step.hours, 0);
  const total = hours(roadmap);
  const done = hours(roadmap.filter(isLearned));
  return {
    learned: roadmap.filter(isLearned).length,
    total: roadmap.length,
    current: roadmap.find((step) => !isLearned(step)) ?? null,
    ratio: total ? done / total : 0,
    weeksLeft: Math.ceil((total - done) / hoursPerWeek),
  };
}

export const stateOf = (step, learned, current) => (learned.includes(step.skill) ? "completed"
  : step.skill === current?.skill ? "current" : "upcoming");

/** Achievements: each one depends only on skills the student marked as learned. */
export function achievementsOf(routes, types) {
  const learned = [...new Set(routes.flatMap((route) => route.learned))];
  const on = (...islands) => learned.filter((skill) => islands.includes(islandKey(skill, types))).length;
  const finished = routes.filter((route) => route.roadmap.every((step) => route.learned.includes(step.skill))).length;
  return [
    { name: "First Discovery", rule: "Learn your first skill", icon: "compass", count: learned.length, goal: 1 },
    { name: "Data Explorer", rule: "Learn 3 skills on Data or Database Island", icon: "chart", count: on("data", "databases"), goal: 3 },
    { name: "AI Pioneer", rule: "Learn 2 skills on AI Island", icon: "spark", count: on("ai"), goal: 2 },
    { name: "Mission Accomplished", rule: "Learn every skill of a route", icon: "flag", count: finished, goal: 1 },
  ].map((item) => ({ ...item, earned: item.count >= item.goal }));
}
