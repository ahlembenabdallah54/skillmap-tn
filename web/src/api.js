// Calls to the Python API. Errors carry a message that can be shown to the user.
async function call(path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, body && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("The server does not answer. Check that \"python -m src.api\" is still running.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data.detail === "string" ? data.detail : "The server refused this request. Check your profile.");
  }
  return data;
}

export const getOptions = () => call("/options");
export const understand = (text) => call("/understand", { text });
export const analyze = (profile) => call("/analyses", profile);
export const updatePlan = (id, kept, approved) => call(`/analyses/${id}/plan`, { kept, approved });
export const getMarket = (category) => call(`/market?category=${encodeURIComponent(category)}`);
