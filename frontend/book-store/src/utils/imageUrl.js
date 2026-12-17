// Cover images are either an uploaded file name (served by the API at /images)
// or a full remote URL, as the seeded catalogue uses.
const API_URL = "http://localhost:5000";

const imageUrl = (coverImage) => {
  if (!coverImage) return "";
  if (/^https?:\/\//i.test(coverImage)) return coverImage;
  return `${API_URL}/images/${coverImage}`;
};

export default imageUrl;
