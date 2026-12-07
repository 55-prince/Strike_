import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axiosClient from '../utils/axiosClient';

export const fetchAllProblems = createAsyncThunk(
    'problem/fetchAll',
    async (_, { rejectWithValue }) => {
        try {
            const { data } = await axiosClient.get('/problem/getAllProblem');
            return Array.isArray(data) ? data : [];
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || error.response?.data || error.message || 'Failed to load problems'
            );
        }
    }
);

export const fetchSolvedProblems = createAsyncThunk(
    'problem/fetchSolved',
    async (_, { rejectWithValue }) => {
        try {
            const { data } = await axiosClient.get('/problem/problemSolvedByUser');
            return Array.isArray(data) ? data.filter(Boolean) : [];
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || error.response?.data || error.message || 'Failed to load solved problems'
            );
        }
    }
);

const problemSlice = createSlice({
    name: 'problem',
    initialState: {
        problems: [],
        solvedProblems: [],
        hasFetched: false,
        loading: false,
        error: null
    },
    reducers: {
        markProblemSolved: (state, action) => {
            const problem = action.payload;
            if (!problem?._id) return;
            const exists = state.solvedProblems.some((sp) => sp && sp._id === problem._id);
            if (!exists) {
                state.solvedProblems.push({
                    _id: problem._id,
                    title: problem.title,
                    difficulty: problem.difficulty,
                    tags: problem.tags
                });
            }
        },
        clearProblemState: (state) => {
            state.problems = [];
            state.solvedProblems = [];
            state.hasFetched = false;
            state.loading = false;
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchAllProblems.pending, (state) => {
                // Only show full loading state on initial load so navigating back keeps cached items visible.
                if (!state.hasFetched) {
                    state.loading = true;
                }
                state.error = null;
            })
            .addCase(fetchAllProblems.fulfilled, (state, action) => {
                state.loading = false;
                state.hasFetched = true;
                state.problems = action.payload;
                state.error = null;
            })
            .addCase(fetchAllProblems.rejected, (state, action) => {
                state.loading = false;
                state.error = typeof action.payload === 'string' ? action.payload : 'Failed to load problems';
            })
            .addCase(fetchSolvedProblems.fulfilled, (state, action) => {
                state.solvedProblems = action.payload;
            });
    }
});

export const { markProblemSolved, clearProblemState } = problemSlice.actions;

export default problemSlice.reducer;
