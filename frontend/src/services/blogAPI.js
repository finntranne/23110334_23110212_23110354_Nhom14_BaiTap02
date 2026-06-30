import api from "./api";

/**
 * Fetch all blogs list
 */
export const fetchBlogs = async () => {
    const response = await api.get("/blogs");
    return response.data;
};

/**
 * Fetch detailed blog by its slug
 * @param {string} slug
 */
export const fetchBlogBySlug = async (slug) => {
    const response = await api.get(`/blogs/${slug}`);
    return response.data;
};

/**
 * Submit answers to a blog's exercises
 * @param {string} blogId
 * @param {Array<number>} answers - selected option indices
 */
export const submitBlogExercises = async (blogId, answers) => {
    const response = await api.post(`/blogs/${blogId}/submit`, { answers });
    return response.data;
};

/**
 * Admin: Create a new blog post
 * @param {Object} blogData
 */
export const createBlogAPI = async (blogData) => {
    const response = await api.post("/blogs", blogData);
    return response.data;
};

/**
 * Admin: Update an existing blog post
 * @param {string} id
 * @param {Object} blogData
 */
export const updateBlogAPI = async (id, blogData) => {
    const response = await api.put(`/blogs/${id}`, blogData);
    return response.data;
};

/**
 * Admin: Delete a blog post
 * @param {string} id
 */
export const deleteBlogAPI = async (id) => {
    const response = await api.delete(`/blogs/${id}`);
    return response.data;
};
