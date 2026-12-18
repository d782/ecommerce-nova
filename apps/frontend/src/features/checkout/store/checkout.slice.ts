import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import type { Product } from '../../products/types/product.types';
import { transactionsService } from '../services/transactions.service';
import type {
  AcceptanceTokens,
  CheckoutState,
  CheckoutStep,
  CheckoutStepOneData,
  CheckoutStepOneDraft,
  CompleteTransactionResult,
} from '../types/checkout.types';
import { loadPersistedCheckout } from '../utils/checkout-storage';

export function createInitialCheckoutState(): CheckoutState {
  const persisted = loadPersistedCheckout();

  if (persisted) {
    return {
      isOpen: true,
      selectedProduct: persisted.selectedProduct,
      currentStep: persisted.currentStep,
      stepOneDraft: persisted.stepOneDraft,
      stepOneData: null,
      idempotencyKey: persisted.idempotencyKey ?? crypto.randomUUID(),
      activeTransactionId: persisted.activeTransactionId,
      acceptanceTokens: null,
      acceptanceStatus: 'idle',
      acceptanceError: null,
      paymentStatus: 'idle',
      paymentError: null,
      recoveryStatus: 'idle',
      transactionResult: persisted.transactionResult,
    };
  }

  return {
    isOpen: false,
    selectedProduct: null,
    currentStep: 1,
    stepOneDraft: null,
    stepOneData: null,
    idempotencyKey: null,
    activeTransactionId: null,
    acceptanceTokens: null,
    acceptanceStatus: 'idle',
    acceptanceError: null,
    paymentStatus: 'idle',
    paymentError: null,
    recoveryStatus: 'idle',
    transactionResult: null,
  };
}

export const fetchAcceptanceTokens = createAsyncThunk<
  AcceptanceTokens,
  void,
  { rejectValue: string }
>(
  'checkout/fetchAcceptanceTokens',
  async (_arg, { signal, rejectWithValue }) => {
    try {
      const response = await transactionsService.getAcceptanceTokens(signal);
      return response.data;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No pudimos cargar los términos y autorizaciones.';
      return rejectWithValue(message);
    }
  },
);

export const fetchTransactionById = createAsyncThunk<
  CompleteTransactionResult,
  string,
  { rejectValue: string }
>(
  'checkout/fetchTransactionById',
  async (transactionId, { signal, rejectWithValue }) => {
    try {
      const response = await transactionsService.getById(transactionId, signal);
      return response.data;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No pudimos recuperar el estado de la transacción.';
      return rejectWithValue(message);
    }
  },
);

interface SubmitPaymentInput {
  product: Product;
  stepOneData: CheckoutStepOneData;
  idempotencyKey: string;
}

export const submitCheckoutPayment = createAsyncThunk<
  CompleteTransactionResult,
  SubmitPaymentInput,
  { rejectValue: string }
>(
  'checkout/submitPayment',
  async (
    { product, stepOneData, idempotencyKey },
    { dispatch, signal, rejectWithValue },
  ) => {
    try {
      const { quantity, card, shipping } = stepOneData;

      const createdResponse = await transactionsService.create(
        {
          productId: product.id,
          quantity,
          name: card.cardHolder,
          country: shipping.country,
          city: shipping.city,
          address: shipping.address,
          email: shipping.email,
          phone: shipping.phone,
        },
        idempotencyKey,
        signal,
      );

      const createdOrder = createdResponse.data;
      dispatch(setActiveTransactionId(createdOrder.transactionId));

      // Si un reintento idempotente devuelve una orden ya finalizada, no reenviar PATCH
      if (createdOrder.status !== 'PENDING') {
        try {
          const refreshed = await transactionsService.getById(
            createdOrder.transactionId,
            signal,
          );
          if (refreshed?.data) {
            return refreshed.data;
          }
        } catch {
          // Fallback al pedido ya retornado por POST /transactions
        }
        return {
          order: createdOrder,
          delivery: null,
        };
      }

      const completedResponse = await transactionsService.complete(
        createdOrder.transactionId,
        {
          cardNumber: card.cardNumber,
          cardHolder: card.cardHolder,
          expiry: card.expiry,
          cvc: card.cvc,
          acceptanceToken: stepOneData.acceptanceToken,
        },
        signal,
      );

      return completedResponse.data;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No pudimos procesar el pago. Intenta nuevamente.';
      return rejectWithValue(message);
    }
  },
);

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: createInitialCheckoutState,
  reducers: {
    openCheckout(state, action: PayloadAction<Product>) {
      state.isOpen = true;
      state.selectedProduct = action.payload;
      state.currentStep = 1;
      state.stepOneDraft = null;
      state.stepOneData = null;
      state.idempotencyKey = crypto.randomUUID();
      state.activeTransactionId = null;
      state.acceptanceTokens = null;
      state.acceptanceStatus = 'idle';
      state.acceptanceError = null;
      state.paymentStatus = 'idle';
      state.paymentError = null;
      state.recoveryStatus = 'idle';
      state.transactionResult = null;
    },
    closeCheckout(state) {
      state.isOpen = false;
      state.selectedProduct = null;
      state.currentStep = 1;
      state.stepOneDraft = null;
      state.stepOneData = null;
      state.idempotencyKey = null;
      state.activeTransactionId = null;
      state.acceptanceTokens = null;
      state.acceptanceStatus = 'idle';
      state.acceptanceError = null;
      state.paymentStatus = 'idle';
      state.paymentError = null;
      state.recoveryStatus = 'idle';
      state.transactionResult = null;
    },
    updateStepOneDraft(state, action: PayloadAction<CheckoutStepOneDraft>) {
      state.stepOneDraft = action.payload;
    },
    setActiveTransactionId(state, action: PayloadAction<string>) {
      state.activeTransactionId = action.payload;
    },
    saveStepOneAndContinue(state, action: PayloadAction<CheckoutStepOneData>) {
      const previousQuantity =
        state.stepOneData?.quantity ?? state.stepOneDraft?.quantity ?? null;
      const quantityChanged =
        previousQuantity !== null &&
        previousQuantity !== action.payload.quantity;

      if (!state.idempotencyKey || quantityChanged) {
        state.idempotencyKey = crypto.randomUUID();
        state.activeTransactionId = null;
      }

      state.stepOneData = action.payload;
      state.stepOneDraft = {
        quantity: action.payload.quantity,
        shipping: action.payload.shipping,
        acceptedPolicies: action.payload.acceptedPolicies,
        acceptedPersonalData: action.payload.acceptedPersonalData,
      };
      state.currentStep = 2;
      state.paymentStatus = 'idle';
      state.paymentError = null;
    },
    goToCheckoutStep(state, action: PayloadAction<CheckoutStep>) {
      state.currentStep = action.payload;
      state.paymentError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAcceptanceTokens.pending, (state) => {
        state.acceptanceStatus = 'loading';
        state.acceptanceError = null;
      })
      .addCase(fetchAcceptanceTokens.fulfilled, (state, action) => {
        state.acceptanceStatus = 'succeeded';
        state.acceptanceTokens = action.payload;
      })
      .addCase(fetchAcceptanceTokens.rejected, (state, action) => {
        if (action.meta.aborted) {
          return;
        }
        state.acceptanceStatus = 'failed';
        state.acceptanceError =
          action.payload ?? 'No pudimos cargar los términos y autorizaciones.';
      })
      .addCase(fetchTransactionById.pending, (state) => {
        state.recoveryStatus = 'loading';
      })
      .addCase(fetchTransactionById.fulfilled, (state, action) => {
        state.recoveryStatus = 'succeeded';
        state.transactionResult = action.payload;
        if (action.payload.order.status !== 'PENDING') {
          state.currentStep = 3;
        }
      })
      .addCase(fetchTransactionById.rejected, (state, action) => {
        if (action.meta.aborted) {
          return;
        }
        state.recoveryStatus = 'failed';
      })
      .addCase(submitCheckoutPayment.pending, (state) => {
        state.paymentStatus = 'submitting';
        state.paymentError = null;
      })
      .addCase(submitCheckoutPayment.fulfilled, (state, action) => {
        state.paymentStatus = 'succeeded';
        state.transactionResult = action.payload;
        state.activeTransactionId = action.payload.order.transactionId;
        state.currentStep = 3;
      })
      .addCase(submitCheckoutPayment.rejected, (state, action) => {
        if (action.meta.aborted) {
          return;
        }
        state.paymentStatus = 'failed';
        state.paymentError =
          action.payload ?? 'No pudimos procesar el pago. Intenta nuevamente.';
      });
  },
});

export const {
  openCheckout,
  closeCheckout,
  updateStepOneDraft,
  setActiveTransactionId,
  saveStepOneAndContinue,
  goToCheckoutStep,
} = checkoutSlice.actions;

export const checkoutReducer = checkoutSlice.reducer;
