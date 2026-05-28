import api from "./api";

export const getMyCourses = async () => {
  const response = await api.get("/my-courses");
  return response;
};
