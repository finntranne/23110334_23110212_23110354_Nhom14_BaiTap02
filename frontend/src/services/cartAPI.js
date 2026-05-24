import api from "./api";

export const getCart = async () => {
  const response = await api.get("/cart");
  return response.data;
};

export const addToCart = async (courseId) => {
  const response = await api.post("/cart", { courseId });
  return response.data;
};

export const removeFromCart = async (courseId) => {
  const response = await api.delete(`/cart/${courseId}`);
  return response.data;
};

export const clearCart = async () => {
  const response = await api.delete("/cart/clear");
  return response.data;
};

export const checkout = async (courseIds) => {
  const response = await api.post("/cart/checkout", { courseIds });
  return response.data;
};
