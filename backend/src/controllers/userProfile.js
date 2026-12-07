const mongoose = require('mongoose');
const User = require('../models/user');
const UserProfile = require('../models/userProfile');
const Problem = require('../models/problem');
const Submission = require('../models/submission');
const { buildAuthUserReply } = require('../utils/authToken');

const SKILL_CATEGORIES = {
    advanced: new Set(['Dp', 'Graph', 'Union Find (DSU)']),
    intermediate: new Set([
        'Hash Table',
        'Binary Search',
        'Sliding Window',
        'Tree',
        'Depth-First Search',
        'Breadth-First Search'
    ]),
    fundamental: new Set(['Array', 'String', 'LinkedList'])
};

const SKILL_DISPLAY_NAMES = {
    Dp: 'Dynamic Programming',
    LinkedList: 'Linked List'
};

const normalizeLanguage = (lang = '') => {
    const val = String(lang).trim().toLowerCase();
    if (val === 'c++' || val === 'cpp') return 'C++';
    if (val === 'javascript' || val === 'js') return 'JavaScript';
    if (val === 'java') return 'Java';
    return lang || 'Other';
};

const toUtcDateKey = (dateInput) => {
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10);
};

const parseUtcDayMs = (dateKey) => Date.parse(`${dateKey}T00:00:00.000Z`);

const computeStreaks = (dateCountMap) => {
    const activeDates = Object.keys(dateCountMap).sort();
    if (activeDates.length === 0) {
        return { totalActiveDays: 0, maxStreak: 0, currentStreak: 0 };
    }

    const DAY_MS = 24 * 60 * 60 * 1000;
    let maxStreak = 1;
    let running = 1;

    for (let i = 1; i < activeDates.length; i++) {
        const diff = parseUtcDayMs(activeDates[i]) - parseUtcDayMs(activeDates[i - 1]);
        if (diff === DAY_MS) {
            running += 1;
            if (running > maxStreak) maxStreak = running;
        } else {
            running = 1;
        }
    }

    const todayKey = toUtcDateKey(new Date());
    const yesterdayKey = toUtcDateKey(Date.now() - DAY_MS);
    const activeSet = new Set(activeDates);

    let currentStreak = 0;
    let cursorMs = null;
    if (activeSet.has(todayKey)) {
        cursorMs = parseUtcDayMs(todayKey);
    } else if (activeSet.has(yesterdayKey)) {
        cursorMs = parseUtcDayMs(yesterdayKey);
    }

    while (cursorMs !== null) {
        const key = new Date(cursorMs).toISOString().slice(0, 10);
        if (!activeSet.has(key)) break;
        currentStreak += 1;
        cursorMs -= DAY_MS;
    }

    return {
        totalActiveDays: activeDates.length,
        maxStreak,
        currentStreak
    };
};

const buildDynamicBadges = ({ solvedTotal, solvedByDifficulty, languages, maxStreak }) => {
    const catalog = [
        {
            badgeId: 'first-strike',
            name: 'First Strike',
            description: 'Solved your first coding problem on Strike',
            tier: 'emerald',
            unlocked: solvedTotal >= 1
        },
        {
            badgeId: 'problem-solver-5',
            name: '5 Problems Club',
            description: 'Solved at least 5 unique coding problems',
            tier: 'sky',
            unlocked: solvedTotal >= 5
        },
        {
            badgeId: 'polyglot-coder',
            name: 'Polyglot Coder',
            description: 'Solved problems in 2 or more languages',
            tier: 'violet',
            unlocked: languages.length >= 2
        },
        {
            badgeId: 'streak-3',
            name: '3-Day Streak',
            description: 'Submitted solutions across 3 consecutive days',
            tier: 'amber',
            unlocked: maxStreak >= 3
        },
        {
            badgeId: 'streak-7',
            name: '7-Day Streak',
            description: 'Submitted solutions across 7 consecutive days',
            tier: 'amber',
            unlocked: maxStreak >= 7
        },
        {
            badgeId: 'hard-crusher',
            name: 'Hard Crusher',
            description: 'Conquered at least 1 Hard difficulty problem',
            tier: 'rose',
            unlocked: solvedByDifficulty.hard >= 1
        }
    ];

    const earned = catalog.filter((b) => b.unlocked);
    return { earned, catalog };
};

const ensureUserProfile = async (userId) => {
    return UserProfile.findOneAndUpdate(
        { userId },
        { $setOnInsert: { userId } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );
};

const sanitizeUrl = (value) => {
    const trimmed = String(value || '').trim();
    if (!trimmed) return '';
    if (!/^https?:\/\/.+/i.test(trimmed)) {
        throw new Error('URLs must start with http:// or https://');
    }
    return trimmed;
};

const computeUserProfilePayload = async (targetUser, viewerId, requestedYear = 'current') => {
    const [profileDoc, allProblems, userSubmissions, allUsers] = await Promise.all([
        ensureUserProfile(targetUser._id),
        Problem.find({}).select('_id title difficulty tags'),
        Submission.find({ userId: targetUser._id }).sort({ createdAt: -1 }),
        User.find({}).select('_id problemSolved createdAt')
    ]);

    const problemMap = new Map();
    const totalByDifficulty = { easy: 0, medium: 0, hard: 0, total: 0 };

    for (const p of allProblems) {
        const idStr = String(p._id);
        problemMap.set(idStr, p);
        const diff = String(p.difficulty || '').toLowerCase();
        if (diff === 'easy' || diff === 'medium' || diff === 'hard') {
            totalByDifficulty[diff] += 1;
        }
        totalByDifficulty.total += 1;
    }

    // Build unique set of valid solved problem IDs from user.problemSolved + accepted submissions
    const solvedIdSet = new Set();
    for (const pid of targetUser.problemSolved || []) {
        const key = String(pid);
        if (problemMap.has(key)) solvedIdSet.add(key);
    }
    for (const sub of userSubmissions) {
        if (sub.status === 'accepted') {
            const key = String(sub.problemId);
            if (problemMap.has(key)) solvedIdSet.add(key);
        }
    }

    const solvedProblemsList = Array.from(solvedIdSet).map((id) => problemMap.get(id));
    const solvedByDifficulty = { easy: 0, medium: 0, hard: 0, total: solvedProblemsList.length };

    const skillCounts = {
        advanced: new Map(),
        intermediate: new Map(),
        fundamental: new Map()
    };

    for (const p of solvedProblemsList) {
        const diff = String(p.difficulty || '').toLowerCase();
        if (diff === 'easy' || diff === 'medium' || diff === 'hard') {
            solvedByDifficulty[diff] += 1;
        }
        const tags = Array.isArray(p.tags) ? p.tags : [p.tags].filter(Boolean);
        for (const tag of tags) {
            if (SKILL_CATEGORIES.advanced.has(tag)) {
                skillCounts.advanced.set(tag, (skillCounts.advanced.get(tag) || 0) + 1);
            } else if (SKILL_CATEGORIES.intermediate.has(tag)) {
                skillCounts.intermediate.set(tag, (skillCounts.intermediate.get(tag) || 0) + 1);
            } else {
                skillCounts.fundamental.set(tag, (skillCounts.fundamental.get(tag) || 0) + 1);
            }
        }
    }

    const formatSkillList = (map) =>
        Array.from(map.entries())
            .map(([tag, count]) => ({
                tag,
                name: SKILL_DISPLAY_NAMES[tag] || tag,
                count
            }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    const skills = {
        advanced: formatSkillList(skillCounts.advanced),
        intermediate: formatSkillList(skillCounts.intermediate),
        fundamental: formatSkillList(skillCounts.fundamental)
    };

    // Language breakdown (unique solved problems per language) & submission heatmap
    const languageProblemsMap = new Map();
    const allDateCounts = {};
    const yearsSet = new Set([new Date().getUTCFullYear()]);
    let acceptedSubmissions = 0;

    const recentAccepted = [];
    const recentSubmissions = [];

    for (const sub of userSubmissions) {
        const dateKey = toUtcDateKey(sub.createdAt);
        if (dateKey) {
            allDateCounts[dateKey] = (allDateCounts[dateKey] || 0) + 1;
            yearsSet.add(Number(dateKey.slice(0, 4)));
        }

        const langLabel = normalizeLanguage(sub.language);
        const linkedProblem = problemMap.get(String(sub.problemId));

        if (sub.status === 'accepted') {
            acceptedSubmissions += 1;
            if (!languageProblemsMap.has(langLabel)) {
                languageProblemsMap.set(langLabel, new Set());
            }
            languageProblemsMap.get(langLabel).add(String(sub.problemId));

            if (linkedProblem && recentAccepted.length < 15) {
                recentAccepted.push({
                    _id: sub._id,
                    problemId: linkedProblem._id,
                    title: linkedProblem.title,
                    difficulty: linkedProblem.difficulty,
                    tags: linkedProblem.tags,
                    language: langLabel,
                    runtime: sub.runtime,
                    memory: sub.memory,
                    createdAt: sub.createdAt
                });
            }
        }

        if (recentSubmissions.length < 30) {
            recentSubmissions.push({
                _id: sub._id,
                problemId: linkedProblem?._id || sub.problemId,
                title: linkedProblem?.title || 'Archived Problem',
                problemExists: Boolean(linkedProblem),
                difficulty: linkedProblem?.difficulty || 'medium',
                language: langLabel,
                status: sub.status,
                runtime: sub.runtime,
                memory: sub.memory,
                testCasesPassed: sub.testCasesPassed,
                testCasesTotal: sub.testCasesTotal,
                errorMessage: sub.errorMessage,
                code: sub.code,
                createdAt: sub.createdAt
            });
        }
    }

    const languages = Array.from(languageProblemsMap.entries())
        .map(([language, problemIds]) => ({
            language,
            solvedCount: problemIds.size
        }))
        .sort((a, b) => b.solvedCount - a.solvedCount);

    const totalSubmissions = userSubmissions.length;
    const acceptanceRate = totalSubmissions > 0
        ? Math.round((acceptedSubmissions / totalSubmissions) * 100)
        : 0;

    // Heatmap range filtering
    const today = new Date();
    const oneYearAgo = new Date(Date.UTC(today.getUTCFullYear() - 1, today.getUTCMonth(), today.getUTCDate()));
    const numericYear = requestedYear !== 'current' ? Number(requestedYear) : null;

    const heatmapData = {};
    let submissionsInRange = 0;

    for (const [dateKey, count] of Object.entries(allDateCounts)) {
        const entryYear = Number(dateKey.slice(0, 4));
        const inRange = numericYear
            ? entryYear === numericYear
            : parseUtcDayMs(dateKey) >= oneYearAgo.getTime();
        if (inRange) {
            heatmapData[dateKey] = count;
            submissionsInRange += count;
        }
    }

    const { totalActiveDays, maxStreak, currentStreak } = computeStreaks(allDateCounts);

    // Compute user rank among all users by valid solved count
    const rankedUsers = allUsers
        .map((u) => {
            const validCount = (u.problemSolved || []).filter((pid) => problemMap.has(String(pid))).length;
            const effectiveCount = String(u._id) === String(targetUser._id)
                ? solvedByDifficulty.total
                : validCount;
            return {
                id: String(u._id),
                solvedCount: effectiveCount,
                createdAt: new Date(u.createdAt || 0).getTime()
            };
        })
        .sort((a, b) => b.solvedCount - a.solvedCount || a.createdAt - b.createdAt);

    const rankIndex = rankedUsers.findIndex((u) => u.id === String(targetUser._id));
    const rank = rankIndex >= 0 ? rankIndex + 1 : rankedUsers.length;
    const totalUsers = Math.max(rankedUsers.length, 1);
    const topPercentage = Math.max(
        1,
        Math.round((rank / totalUsers) * 1000) / 10
    );

    const { earned: earnedBadges, catalog: badgeCatalog } = buildDynamicBadges({
        solvedTotal: solvedByDifficulty.total,
        solvedByDifficulty,
        languages,
        maxStreak
    });

    // Derive dynamic Strike rating when user hasn't participated in formal contests yet
    const derivedRating = 1500 + solvedByDifficulty.easy * 15 + solvedByDifficulty.medium * 35 + solvedByDifficulty.hard * 70;
    const displayRating = profileDoc.contestStats?.attended > 0
        ? profileDoc.contestStats.rating
        : derivedRating;

    const derivedLevel = displayRating >= 2100
        ? 'Guardian'
        : displayRating >= 1800
            ? 'Knight'
            : displayRating >= 1600
                ? 'Apprentice'
                : 'Starter';

    const ratingHistory = profileDoc.contestStats?.history?.length > 0
        ? profileDoc.contestStats.history
        : buildProgressRatingSeries(solvedByDifficulty.total, derivedRating);

    const isOwner = String(targetUser._id) === String(viewerId);
    const isFollowing = (profileDoc.followers || []).some((id) => String(id) === String(viewerId));

    const fallbackHandle = targetUser.username || String(targetUser.emailId || '').split('@')[0] || 'coder';

    return {
        isOwner,
        isFollowing,
        user: {
            _id: targetUser._id,
            firstName: targetUser.firstName,
            lastName: targetUser.lastName || '',
            emailId: isOwner ? targetUser.emailId : undefined,
            username: targetUser.username || '',
            displayHandle: fallbackHandle,
            role: targetUser.role,
            age: targetUser.age || null,
            avatarUrl: targetUser.avatarUrl || '',
            bio: targetUser.bio || '',
            location: targetUser.location || '',
            githubUrl: targetUser.githubUrl || profileDoc.socialLinks?.github || '',
            websiteUrl: targetUser.websiteUrl || profileDoc.socialLinks?.website || '',
            profileVisibility: targetUser.profileVisibility || 'public',
            createdAt: targetUser.createdAt
        },
        profile: {
            headline: profileDoc.headline || '',
            company: profileDoc.company || '',
            school: profileDoc.school || '',
            preferredLanguage: profileDoc.preferredLanguage || 'c++',
            socialLinks: {
                github: profileDoc.socialLinks?.github || targetUser.githubUrl || '',
                linkedin: profileDoc.socialLinks?.linkedin || '',
                twitter: profileDoc.socialLinks?.twitter || '',
                website: profileDoc.socialLinks?.website || targetUser.websiteUrl || ''
            },
            followersCount: (profileDoc.followers || []).length,
            followingCount: (profileDoc.following || []).length,
            communityStats: {
                views: profileDoc.communityStats?.views || 0,
                viewsLastWeek: profileDoc.communityStats?.viewsLastWeek || 0,
                solutions: Math.max(profileDoc.communityStats?.solutions || 0, solvedByDifficulty.total),
                discuss: profileDoc.communityStats?.discuss || 0,
                reputation: Math.max(profileDoc.communityStats?.reputation || 0, solvedByDifficulty.total * 10)
            },
            contestStats: {
                rating: displayRating,
                level: profileDoc.contestStats?.attended > 0 ? profileDoc.contestStats.level : derivedLevel,
                globalRank: rank,
                totalParticipants: totalUsers,
                attended: profileDoc.contestStats?.attended || 0,
                topPercentage,
                history: ratingHistory
            }
        },
        stats: {
            rank,
            totalUsers,
            topPercentage,
            solved: solvedByDifficulty,
            totalProblems: totalByDifficulty,
            totalSubmissions,
            acceptedSubmissions,
            acceptanceRate,
            languages,
            skills,
            heatmap: {
                selectedYear: numericYear ? String(numericYear) : 'current',
                availableYears: Array.from(yearsSet).sort((a, b) => b - a),
                submissionsInRange,
                totalActiveDays,
                maxStreak,
                currentStreak,
                counts: heatmapData
            },
            badges: {
                count: earnedBadges.length,
                mostRecent: earnedBadges[earnedBadges.length - 1] || null,
                earned: earnedBadges,
                catalog: badgeCatalog
            },
            recentAccepted,
            recentSubmissions,
            solvedProblems: solvedProblemsList.map((p) => ({
                _id: p._id,
                title: p.title,
                difficulty: p.difficulty,
                tags: p.tags
            }))
        }
    };
};

const buildProgressRatingSeries = (solvedTotal, currentRating) => {
    const base = 1500;
    const points = 6;
    const step = (currentRating - base) / points;
    const now = new Date();
    const series = [];

    for (let i = points; i >= 0; i--) {
        const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
        const val = i === 0
            ? currentRating
            : Math.round(base + step * (points - i) + (solvedTotal > 0 && i % 2 === 1 ? -12 : 0));
        series.push({
            contestName: d.toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }),
            rating: val,
            date: d.toISOString()
        });
    }
    return series;
};

const getMyProfile = async (req, res) => {
    try {
        const year = req.query.year || 'current';
        const payload = await computeUserProfilePayload(req.result, req.result._id, year);
        return res.status(200).json(payload);
    } catch (err) {
        console.error('Failed to load my profile:', err);
        return res.status(500).json({ message: 'Unable to load profile.' });
    }
};

const getProfileByIdentifier = async (req, res) => {
    try {
        const { identifier } = req.params;
        const year = req.query.year || 'current';

        let targetUser = null;
        if (mongoose.Types.ObjectId.isValid(identifier)) {
            targetUser = await User.findById(identifier);
        }
        if (!targetUser) {
            targetUser = await User.findOne({ username: String(identifier).trim().toLowerCase() });
        }

        if (!targetUser) {
            return res.status(404).json({ message: 'User profile not found.' });
        }

        const isOwner = String(targetUser._id) === String(req.result._id);
        if (targetUser.profileVisibility === 'private' && !isOwner) {
            return res.status(403).json({ message: 'This profile is set to private.' });
        }

        if (!isOwner) {
            await UserProfile.findOneAndUpdate(
                { userId: targetUser._id },
                { $inc: { 'communityStats.views': 1, 'communityStats.viewsLastWeek': 1 } },
                { upsert: true }
            );
        }

        const payload = await computeUserProfilePayload(targetUser, req.result._id, year);
        return res.status(200).json(payload);
    } catch (err) {
        console.error('Failed to load profile:', err);
        return res.status(500).json({ message: 'Unable to load profile.' });
    }
};

const updateMyProfile = async (req, res) => {
    try {
        const userId = req.result._id;
        const {
            firstName,
            lastName,
            username,
            age,
            avatarUrl,
            bio,
            location,
            githubUrl,
            websiteUrl,
            linkedinUrl,
            twitterUrl,
            headline,
            company,
            school,
            profileVisibility,
            preferredLanguage
        } = req.body || {};

        const userSet = {};
        const userUnset = {};

        if (firstName !== undefined) {
            const cleanFirst = String(firstName).trim();
            if (cleanFirst.length < 3 || cleanFirst.length > 20) {
                return res.status(400).json({ message: 'First name must be between 3 and 20 characters.' });
            }
            userSet.firstName = cleanFirst;
        }

        if (lastName !== undefined) {
            const cleanLast = String(lastName).trim();
            if (cleanLast.length === 0) {
                userUnset.lastName = 1;
            } else if (cleanLast.length < 3 || cleanLast.length > 20) {
                return res.status(400).json({ message: 'Last name must be between 3 and 20 characters.' });
            } else {
                userSet.lastName = cleanLast;
            }
        }

        if (username !== undefined) {
            const cleanUsername = String(username).trim().toLowerCase();
            if (cleanUsername.length === 0) {
                userUnset.username = 1;
            } else {
                if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
                    return res.status(400).json({
                        message: 'Username must be 3–24 characters using only lowercase letters, numbers, and underscores.'
                    });
                }
                const existing = await User.findOne({ username: cleanUsername, _id: { $ne: userId } });
                if (existing) {
                    return res.status(409).json({ message: 'This username is already taken.' });
                }
                userSet.username = cleanUsername;
            }
        }

        if (age !== undefined) {
            if (age === '' || age === null) {
                userUnset.age = 1;
            } else {
                const parsedAge = Number(age);
                if (!Number.isFinite(parsedAge) || parsedAge < 6 || parsedAge > 80) {
                    return res.status(400).json({ message: 'Age must be between 6 and 80.' });
                }
                userSet.age = parsedAge;
            }
        }

        if (bio !== undefined) {
            const cleanBio = String(bio).trim();
            if (cleanBio.length > 280) {
                return res.status(400).json({ message: 'Bio cannot exceed 280 characters.' });
            }
            userSet.bio = cleanBio;
        }

        if (location !== undefined) {
            userSet.location = String(location).trim().slice(0, 80);
        }

        if (avatarUrl !== undefined) {
            userSet.avatarUrl = sanitizeUrl(avatarUrl);
        }
        if (githubUrl !== undefined) {
            userSet.githubUrl = sanitizeUrl(githubUrl);
        }
        if (websiteUrl !== undefined) {
            userSet.websiteUrl = sanitizeUrl(websiteUrl);
        }
        if (profileVisibility !== undefined) {
            if (!['public', 'private'].includes(profileVisibility)) {
                return res.status(400).json({ message: 'Invalid profile visibility option.' });
            }
            userSet.profileVisibility = profileVisibility;
        }

        const userUpdateQuery = {};
        if (Object.keys(userSet).length > 0) userUpdateQuery.$set = userSet;
        if (Object.keys(userUnset).length > 0) userUpdateQuery.$unset = userUnset;

        const updatedUser = Object.keys(userUpdateQuery).length > 0
            ? await User.findByIdAndUpdate(userId, userUpdateQuery, { new: true, runValidators: true })
            : await User.findById(userId);

        const profileSet = {};
        if (headline !== undefined) profileSet.headline = String(headline).trim().slice(0, 120);
        if (company !== undefined) profileSet.company = String(company).trim().slice(0, 80);
        if (school !== undefined) profileSet.school = String(school).trim().slice(0, 100);
        if (githubUrl !== undefined) profileSet['socialLinks.github'] = sanitizeUrl(githubUrl);
        if (websiteUrl !== undefined) profileSet['socialLinks.website'] = sanitizeUrl(websiteUrl);
        if (linkedinUrl !== undefined) profileSet['socialLinks.linkedin'] = sanitizeUrl(linkedinUrl);
        if (twitterUrl !== undefined) profileSet['socialLinks.twitter'] = sanitizeUrl(twitterUrl);
        if (preferredLanguage !== undefined && ['c++', 'java', 'javascript'].includes(preferredLanguage)) {
            profileSet.preferredLanguage = preferredLanguage;
        }

        if (Object.keys(profileSet).length > 0) {
            await UserProfile.findOneAndUpdate(
                { userId },
                { $set: profileSet, $setOnInsert: { userId } },
                { upsert: true, new: true, setDefaultsOnInsert: true }
            );
        }

        const fullPayload = await computeUserProfilePayload(updatedUser, userId, req.query.year || 'current');
        return res.status(200).json({
            ...fullPayload,
            authUser: buildAuthUserReply(updatedUser),
            message: 'Profile updated successfully'
        });
    } catch (err) {
        if (err?.code === 11000) {
            return res.status(409).json({ message: 'This username is already taken.' });
        }
        return res.status(400).json({ message: err?.message || 'Failed to update profile.' });
    }
};

const toggleFollow = async (req, res) => {
    try {
        const viewerId = req.result._id;
        const { identifier } = req.params;

        let targetUser = null;
        if (mongoose.Types.ObjectId.isValid(identifier)) {
            targetUser = await User.findById(identifier);
        }
        if (!targetUser) {
            targetUser = await User.findOne({ username: String(identifier).trim().toLowerCase() });
        }

        if (!targetUser) {
            return res.status(404).json({ message: 'User not found.' });
        }
        if (String(targetUser._id) === String(viewerId)) {
            return res.status(400).json({ message: 'You cannot follow yourself.' });
        }

        const [targetProfile] = await Promise.all([
            ensureUserProfile(targetUser._id),
            ensureUserProfile(viewerId)
        ]);

        const alreadyFollowing = targetProfile.followers.some((id) => String(id) === String(viewerId));

        if (alreadyFollowing) {
            await Promise.all([
                UserProfile.updateOne({ userId: targetUser._id }, { $pull: { followers: viewerId } }),
                UserProfile.updateOne({ userId: viewerId }, { $pull: { following: targetUser._id } })
            ]);
        } else {
            await Promise.all([
                UserProfile.updateOne({ userId: targetUser._id }, { $addToSet: { followers: viewerId } }),
                UserProfile.updateOne({ userId: viewerId }, { $addToSet: { following: targetUser._id } })
            ]);
        }

        const updatedTarget = await UserProfile.findOne({ userId: targetUser._id });
        return res.status(200).json({
            isFollowing: !alreadyFollowing,
            followersCount: updatedTarget.followers.length
        });
    } catch (err) {
        console.error('Failed to toggle follow:', err);
        return res.status(500).json({ message: 'Unable to update follow status.' });
    }
};

module.exports = {
    getMyProfile,
    getProfileByIdentifier,
    updateMyProfile,
    toggleFollow
};
