// Cover images are either an uploaded file name (served by the API at /images)
// or a full remote URL, as the seeded catalogue uses.
import API_BASE from "./apiBase";

const imageUrl = (coverImage) => {
  if (!coverImage) return "";
  if (/^(https?:|data:)/i.test(coverImage)) return coverImage;
  return `${API_BASE}/images/${coverImage}`;
};

export default imageUrl;
