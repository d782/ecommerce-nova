import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type {
  PaginationMeta,
  PaginationParams,
} from '../../../shared/api/api-response.types';
import { productsService } from '../services/products.service';
import type { Product } from '../types/product.types';

interface ProductsState {
  items: Product[];
  meta: PaginationMeta | null;
  page: number;
  limit: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: ProductsState = {
  items: [],
  meta: null,
  page: 1,
  limit: 8,
  status: 'idle',
  error: null,
};

export const fetchProducts = createAsyncThunk(
  'products/fetchAll',
  async (params: PaginationParams | undefined, { signal, rejectWithValue }) => {
    try {
      const response = await productsService.getAll(params, signal);
      return {
        items: response.data,
        meta: response.meta,
        page: params?.page ?? response.meta?.page ?? 1,
        limit: params?.limit ?? response.meta?.limit ?? 8,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No pudimos cargar los productos.';
      return rejectWithValue(message);
    }
  },
);

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items;
        state.meta = action.payload.meta;
        state.page = action.payload.page;
        state.limit = action.payload.limit;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        if (action.meta.aborted) {
          return;
        }
        state.status = 'failed';
        state.error =
          typeof action.payload === 'string'
            ? action.payload
            : 'No pudimos cargar los productos.';
      });
  },
});

export const productsReducer = productsSlice.reducer;
