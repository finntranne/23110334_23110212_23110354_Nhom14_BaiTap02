import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { reviewAPI } from "../../services/reviewAPI";

const initialState = {
  reviews: [],
  loading: false,
  error: null,
};

export const fetchReviewsByCourseId = createAsyncThunk(
  "review/fetchReviewsByCourseId",
  async (courseId, thunkAPI) => {
    try {
      const res = await reviewAPI.getReviewsByCourseId(courseId);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.response.data);
    }
  },
);

export const createReviewThunk = createAsyncThunk(
  "review/createReview",
  async ({ courseId, rating, comment }, thunkAPI) => {
    try {
      const res = await reviewAPI.createReview(courseId, { rating, comment });
      thunkAPI.dispatch(fetchReviewsByCourseId(courseId));
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Không thể gửi đánh giá"
      );
    }
  }
);

export const updateReviewThunk = createAsyncThunk(
  "review/updateReview",
  async ({ courseId, reviewId, rating, comment }, thunkAPI) => {
    try {
      const res = await reviewAPI.updateReview(reviewId, { rating, comment });
      thunkAPI.dispatch(fetchReviewsByCourseId(courseId));
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.message || "Không thể cập nhật đánh giá"
      );
    }
  }
);

const reviewSlice = createSlice({
  name: "review",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchReviewsByCourseId.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReviewsByCourseId.fulfilled, (state, action) => {
        state.loading = false;
        state.reviews = action.payload;
      })
      .addCase(fetchReviewsByCourseId.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch reviews";
      });
  },
});

export default reviewSlice.reducer;
