import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as cartAPI from '../../services/cartAPI';

export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    try {
      const response = await cartAPI.getCart();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch cart');
    }
  }
);

export const addToCartThunk = createAsyncThunk(
  'cart/addToCart',
  async (courseId, { dispatch, rejectWithValue }) => {
    try {
      await cartAPI.addToCart(courseId);
      dispatch(fetchCart());
      return courseId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to add to cart');
    }
  }
);

export const removeFromCartThunk = createAsyncThunk(
  'cart/removeFromCart',
  async (courseId, { dispatch, rejectWithValue }) => {
    try {
      await cartAPI.removeFromCart(courseId);
      dispatch(fetchCart());
      return courseId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to remove from cart');
    }
  }
);

export const clearCartThunk = createAsyncThunk(
  "cart/clear",
  async (_, { dispatch, rejectWithValue }) => {
    try {
      await cartAPI.clearCart();
      dispatch(fetchCart());
      return true;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to clear cart",
      );
    }
  },
);

export const checkoutThunk = createAsyncThunk(
  "cart/checkout",
  async (courseIds, { dispatch, rejectWithValue }) => {
    try {
      await cartAPI.checkout(courseIds);
      dispatch(fetchCart());
      return true;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to checkout",
      );
    }
  },
);

const initialState = {
  items: [],
  cartId: null,
  loading: false,
  error: null,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    clearCartState: (state) => {
      state.items = [];
      state.cartId = null;
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.cartId = action.payload?.id || null;
        state.items = action.payload?.CartItems || [];
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearCartState } = cartSlice.actions;
export default cartSlice.reducer;
