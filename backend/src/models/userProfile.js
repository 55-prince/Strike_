const mongoose = require('mongoose');
const { Schema } = mongoose;

const badgeSchema = new Schema(
    {
        badgeId: { type: String, required: true },
        name: { type: String, required: true },
        description: { type: String, default: '' },
        tier: { type: String, default: 'emerald' },
        earnedAt: { type: Date, default: Date.now }
    },
    { _id: false }
);

const ratingHistorySchema = new Schema(
    {
        contestName: { type: String, required: true },
        rating: { type: Number, required: true },
        rank: { type: Number, default: 0 },
        date: { type: Date, default: Date.now }
    },
    { _id: false }
);

const userProfileSchema = new Schema(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'user',
            required: true,
            unique: true,
            index: true
        },
        headline: {
            type: String,
            maxlength: 120,
            trim: true,
            default: ''
        },
        company: {
            type: String,
            maxlength: 80,
            trim: true,
            default: ''
        },
        school: {
            type: String,
            maxlength: 100,
            trim: true,
            default: ''
        },
        socialLinks: {
            github: { type: String, trim: true, default: '' },
            linkedin: { type: String, trim: true, default: '' },
            twitter: { type: String, trim: true, default: '' },
            website: { type: String, trim: true, default: '' }
        },
        followers: {
            type: [{ type: Schema.Types.ObjectId, ref: 'user' }],
            default: []
        },
        following: {
            type: [{ type: Schema.Types.ObjectId, ref: 'user' }],
            default: []
        },
        communityStats: {
            views: { type: Number, default: 0 },
            viewsLastWeek: { type: Number, default: 0 },
            solutions: { type: Number, default: 0 },
            discuss: { type: Number, default: 0 },
            reputation: { type: Number, default: 0 }
        },
        contestStats: {
            rating: { type: Number, default: 1500 },
            level: { type: String, default: 'Starter' },
            attended: { type: Number, default: 0 },
            history: { type: [ratingHistorySchema], default: [] }
        },
        badges: {
            type: [badgeSchema],
            default: []
        },
        preferredLanguage: {
            type: String,
            enum: ['c++', 'java', 'javascript'],
            default: 'c++'
        }
    },
    {
        timestamps: true
    }
);

const UserProfile = mongoose.model('userProfile', userProfileSchema);

module.exports = UserProfile;
