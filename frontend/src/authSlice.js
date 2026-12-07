import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axiosClient, { clearStoredToken, setStoredToken } from './utils/axiosClient';

const getErrorMessage = (payload) => {
    if (typeof payload === 'string' && payload.trim()) {
        return payload.replace(/^Error:\s*/i, '');
    }

    return payload?.message ||
           payload?.error ||
           'Something went wrong. Please try again.';
};

// REGISTER USER
export const registerUser = createAsyncThunk(
    'auth/register',
    async (userData, { rejectWithValue }) => {
        try {
            const response = await axiosClient.post('/user/register', userData);
            if (response.data?.token) {
                setStoredToken(response.data.token);
            }
            return response.data.user;
        } catch (error) {
            return rejectWithValue(
                error.response?.data || error.message
            );
        }
    }
);

// LOGIN USER
export const loginUser = createAsyncThunk(
    'auth/login',
    async (credentials, { rejectWithValue }) => {
        try {
            const response = await axiosClient.post('/user/login', credentials);
            if (response.data?.token) {
                setStoredToken(response.data.token);
            }
            return response.data.user;
        } catch (error) {
            return rejectWithValue(
                error.response?.data || error.message
            );
        }
    }
);

// CHECK AUTHENTICATION
export const checkAuth = createAsyncThunk(
    'auth/check',
    async (_, { rejectWithValue }) => {
        try {
            const { data } = await axiosClient.get('/user/check');
            return data.user;
        } catch (error) {
            if (error.response?.status === 401) {
                clearStoredToken();
                return rejectWithValue(null);
            }

            return rejectWithValue(
                error.response?.data || error.message
            );
        }
    }
);

// LOGOUT USER
export const logoutUser = createAsyncThunk(
    'auth/logout',
    async (_, { rejectWithValue }) => {
        try {
            await axiosClient.post('/user/logout');
            clearStoredToken();
            return null;
        } catch (error) {
            clearStoredToken();
            return rejectWithValue(
                error.response?.data || error.message
            );
        }
    }
);

const authSlice = createSlice({
    name: 'auth',

    initialState: {
        user: null,
        isAuthenticated: false,
        authChecked: false,
        checkingAuth: true,
        loading: false,
        error: null,
        authCheckError: null
    },

    reducers: {
        clearAuthError: (state) => {
            state.error = null;
        },
        updateAuthUser: (state, action) => {
            if (action.payload && state.user) {
                state.user = { ...state.user, ...action.payload };
            } else if (action.payload) {
                state.user = action.payload;
            }
        }
    },

    extraReducers: (builder) => {
        builder
            // REGISTER USER
            .addCase(registerUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(registerUser.fulfilled, (state, action) => {
                state.loading = false;
                state.isAuthenticated = !!action.payload;
                state.authChecked = true;
                state.checkingAuth = false;
                state.user = action.payload;
                state.error = null;
            })
            .addCase(registerUser.rejected, (state, action) => {
                state.loading = false;
                state.error = getErrorMessage(action.payload);
                state.isAuthenticated = false;
                state.user = null;
            })

            // LOGIN USER
            .addCase(loginUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.loading = false;
                state.isAuthenticated = !!action.payload;
                state.authChecked = true;
                state.checkingAuth = false;
                state.user = action.payload;
                state.error = null;
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false;
                state.error = getErrorMessage(action.payload);
                state.isAuthenticated = false;
                state.user = null;
            })

            // CHECK AUTH
            .addCase(checkAuth.pending, (state) => {
                state.checkingAuth = true;
                state.authCheckError = null;
            })
            .addCase(checkAuth.fulfilled, (state, action) => {
                state.checkingAuth = false;
                state.authChecked = true;
                state.isAuthenticated = !!action.payload;
                state.user = action.payload;
                state.authCheckError = null;
                state.error = null;
            })
            .addCase(checkAuth.rejected, (state, action) => {
                state.checkingAuth = false;
                state.authChecked = true;
                state.isAuthenticated = false;
                state.user = null;
                state.authCheckError =
                    action.payload === null
                        ? null
                        : getErrorMessage(action.payload);
                state.error = null;
            })

            // LOGOUT USER
            .addCase(logoutUser.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(logoutUser.fulfilled, (state) => {
                state.loading = false;
                state.user = null;
                state.isAuthenticated = false;
                state.authChecked = true;
                state.error = null;
            })
            .addCase(logoutUser.rejected, (state, action) => {
                state.loading = false;
                state.user = null;
                state.isAuthenticated = false;
                state.authChecked = true;
                state.error = getErrorMessage(action.payload);
            });
    }
});

export const { clearAuthError, updateAuthUser } = authSlice.actions;

export default authSlice.reducer;
