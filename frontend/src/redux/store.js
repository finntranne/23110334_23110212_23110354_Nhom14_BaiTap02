import { configureStore } from "@reduxjs/toolkit";

import authReducer from "./slices/authSlice";
import profileReducer from "./slices/profileSlice";
import courseReducer from "./slices/courseSlice";
import sectionReducer from "./slices/sectionSlice";
import reviewReducer from "./slices/reviewSlice";
import cartReducer from "./slices/cartSlice";
import notificationReducer from "./slices/notificationSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    profile: profileReducer,
    course: courseReducer,
    section: sectionReducer,
    review: reviewReducer,
    cart: cartReducer,
    notification: notificationReducer,
  },
});

export default store;
