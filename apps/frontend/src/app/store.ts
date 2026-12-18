import { configureStore } from '@reduxjs/toolkit';
import { checkoutReducer } from '../features/checkout/store/checkout.slice';
import { savePersistedCheckout } from '../features/checkout/utils/checkout-storage';
import { productsReducer } from '../features/products/store/products.slice';

export const store = configureStore({
  reducer: {
    products: productsReducer,
    checkout: checkoutReducer,
  },
});

store.subscribe(() => {
  savePersistedCheckout(store.getState().checkout);
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
