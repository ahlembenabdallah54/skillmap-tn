// Calls to the Python API. Errors carry a message that can be shown to the user.
async function ask(path, body, method) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body && { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("The server does not answer. Check that \"python -m src.api\" is still running.");
  }
  // The session is closed or too old: the application goes back to the public pages
  if (response.status === 401 && response.headers.get("X-Session") === "none") window.dispatchEvent(new Event("skillmap-session-ended"));
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data.detail === "string" ? data.detail : "The server refused this request. Check what you typed.");
  }
  return response;
}

async function call(path, body, method = body ? "POST" : "GET") {
  const response = await ask(path, body, method);
  return response.status === 204 ? null : response.json().catch(() => ({}));
}

/** The analysis, with onStep(name) each time the server finishes a step. */
export async function analyze(profile, onStep = () => {}) {
  const reader = (await ask("/analyses/stream", profile, "POST")).body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  let result = null;
  const read = (line) => {
    if (!line) return;
    const data = JSON.parse(line);
    if (data.error) throw new Error(data.error);
    if (data.step) onStep(data.step);
    if (data.result) result = data.result;
  };
  for (;;) {
    let part;
    try {
      part = await reader.read();
    } catch {
      throw new Error("The connection stopped during the analysis. Try again.");
    }
    if (part.done) break;
    const lines = (rest + part.value).split("\n");
    rest = lines.pop();
    lines.forEach(read);
  }
  read(rest);
  if (!result) throw new Error("The analysis stopped before the end. Try again.");
  return result;
}

export const getOptions = () => call("/options");
export const getCoach = () => call("/coach");
export const talk = (text, profile, asked) => call("/coach", { text, profile, asked });
export const updatePlan = (id, kept, approved) => call(`/analyses/${id}/plan`, { kept, approved });
export const getNetwork = () => call("/network");
export const getMarket = (category) => call(`/market?category=${encodeURIComponent(category)}`);

export const getMarketOverview = (period) => call(`/overview?period=${period}`);

export const saveRoute = (id, kept) => call(`/analyses/${id}/save`, { kept, approved: true });

export const getMe = () => call("/me");
export const createAccount = (username, password) => call("/account", { username, password });
export const logIn = (username, password, remember) => call("/session", { username, password, remember });
export const logOut = () => call("/session", undefined, "DELETE");
export const changePassword = (current, next) => call("/me/password", { current, new: next }, "PUT");
export const deleteAccount = (password) => call("/me/delete", { password });
export const getRoutes = () => call("/me/routes");
export const setLearned = (id, skills) => call(`/me/routes/${id}/learned`, { skills }, "PUT");
export const deleteRoute = (id) => call(`/me/routes/${id}`, undefined, "DELETE");

export const getFaculty = () => call("/faculty");
export const setTaught = (skills) => call("/faculty/taught", { skills }, "PUT");

export const getOverview = () => call("/admin/overview");
export const getUsers = () => call("/admin/users");
export const addFaculty = (username) => call("/admin/faculty", { username });
export const setActive = (id, active) => call(`/admin/users/${id}/active`, { active }, "PUT");
export const resetPassword = (id) => call(`/admin/users/${id}/password`, undefined, "POST");
