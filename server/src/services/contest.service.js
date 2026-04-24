const Contest = require('../models/Contest');
const Registration = require('../models/Registration');
const Problem = require('../models/Problem');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

class ContestService {
  // Create a new contest
  async createContest(userId, contestData) {
    const contest = await Contest.create({
      ...contestData,
      creator: userId,
    });

    // Add contest to user's created list
    await User.findByIdAndUpdate(userId, {
      $push: { contestsCreated: contest._id },
    });

    return contest;
  }

  // Get all public contests (with optional filters)
  async getAllContests(query = {}) {
    const {
      status,
      visibility = 'public',
      page = 1,
      limit = 10,
      sort = '-createdAt',
    } = query;

    const filter = {};

    // Only show public contests to general users
    if (visibility) {
      filter.visibility = visibility;
    }

    // Filter by status if provided
    if (status) {
      filter.status = status;
    }

    const skip = (page - 1) * limit;

    const contests = await Contest.find(filter)
      .populate('creator', 'username displayName')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Contest.countDocuments(filter);

    return {
      contests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get contest by ID or slug
    async getContestById(identifier) {
    let contest;

    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
      contest = await Contest.findById(identifier)
        .populate('creator', 'username displayName')
        .populate('problems');
    } else {
      contest = await Contest.findOne({
        $or: [
          { slug: identifier },
          { shareLink: identifier },
        ],
      })
        .populate('creator', 'username displayName')
        .populate('problems');
    }

    if (!contest) {
      throw ApiError.notFound('Contest not found');
    }

    // Auto-update status based on current time
    const now = new Date();
    let newStatus = contest.status;

    if (now < contest.startTime) {
      newStatus = 'upcoming';
    } else if (now >= contest.startTime && now <= contest.endTime) {
      newStatus = 'live';
    } else if (now > contest.endTime) {
      newStatus = 'ended';
    }

    if (contest.status !== newStatus) {
      contest.status = newStatus;
      await contest.save();
    }

    return contest;
  }

  // async getContestById(identifier) {
  //   let contest;

  //   // Try finding by ID first, then by slug
  //   if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
  //     contest = await Contest.findById(identifier)
  //       .populate('creator', 'username displayName')
  //       .populate('problems');
  //   } else {
  //     contest = await Contest.findOne({ slug: identifier })
  //       .populate('creator', 'username displayName')
  //       .populate('problems');
  //   }

  //   if (!contest) {
  //     throw ApiError.notFound('Contest not found');
  //   }

  //   // Auto-update status based on current time
  //   const currentStatus = contest.updateStatus();
  //   if (contest.status !== currentStatus) {
  //     await contest.save();
  //   }

  //   return contest;
  // }

  
  // Update contest (only by creator)
  async updateContest(contestId, userId, updateData) {
    const contest = await Contest.findById(contestId);

    if (!contest) {
      throw ApiError.notFound('Contest not found');
    }

    if (contest.creator.toString() !== userId.toString()) {
      throw ApiError.forbidden('Only the contest creator can update this contest');
    }

    // Don't allow updates if contest is live or ended
    if (contest.status === 'live') {
      throw ApiError.badRequest('Cannot update a live contest');
    }

    if (contest.status === 'ended') {
      throw ApiError.badRequest('Cannot update an ended contest');
    }

    // Apply updates
    const allowedFields = ['title', 'description', 'startTime', 'duration', 'visibility', 'settings'];
    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        contest[field] = updateData[field];
      }
    }

    // If changing to private, generate invite code
    if (updateData.visibility === 'private' && !contest.inviteCode) {
      const { generateInviteCode } = require('../utils/helpers');
      contest.inviteCode = generateInviteCode();
    }

    await contest.save();
    return contest;
  }

  // Delete contest (only by creator, only if not live)
  async deleteContest(contestId, userId) {
    const contest = await Contest.findById(contestId);

    if (!contest) {
      throw ApiError.notFound('Contest not found');
    }

    if (contest.creator.toString() !== userId.toString()) {
      throw ApiError.forbidden('Only the contest creator can delete this contest');
    }

    if (contest.status === 'live') {
      throw ApiError.badRequest('Cannot delete a live contest');
    }

    // Delete all related data
    await Problem.deleteMany({ contest: contestId });
    await Registration.deleteMany({ contest: contestId });

    // Remove from creator's list
    await User.findByIdAndUpdate(userId, {
      $pull: { contestsCreated: contestId },
    });

    await Contest.findByIdAndDelete(contestId);

    return { message: 'Contest deleted successfully' };
  }

  // Register user for a public contest
  async registerForContest(contestId, userId) {
    const contest = await Contest.findById(contestId);

    if (!contest) {
      throw ApiError.notFound('Contest not found');
    }

    if (contest.status === 'ended') {
      throw ApiError.badRequest('This contest has already ended');
    }

    if (contest.visibility === 'private') {
      throw ApiError.forbidden('This is a private contest. Use invite code to join.');
    }

    // Check if already registered
    const existingReg = await Registration.findOne({
      user: userId,
      contest: contestId,
    });

    if (existingReg) {
      throw ApiError.conflict('You are already registered for this contest');
    }

    // Create registration
    const registration = await Registration.create({
      user: userId,
      contest: contestId,
    });

    // Add user to contest's registered list and increment count
    await Contest.findByIdAndUpdate(contestId, {
      $push: { registeredUsers: userId },
      $inc: { participantCount: 1 },
    });

    // Add contest to user's participated list
    await User.findByIdAndUpdate(userId, {
      $push: { contestsParticipated: contestId },
    });

    return registration;
  }

  // Join private contest via invite code
  async joinPrivateContest(inviteCode, userId) {
    const contest = await Contest.findOne({ inviteCode: inviteCode.toUpperCase() });

    if (!contest) {
      throw ApiError.notFound('Invalid invite code. Contest not found.');
    }

    if (contest.status === 'ended') {
      throw ApiError.badRequest('This contest has already ended');
    }

    // Check if already registered
    const existingReg = await Registration.findOne({
      user: userId,
      contest: contest._id,
    });

    if (existingReg) {
      throw ApiError.conflict('You are already registered for this contest');
    }

    // Create registration
    const registration = await Registration.create({
      user: userId,
      contest: contest._id,
    });

    // Add user to contest
    await Contest.findByIdAndUpdate(contest._id, {
      $push: { registeredUsers: userId },
      $inc: { participantCount: 1 },
    });

    await User.findByIdAndUpdate(userId, {
      $push: { contestsParticipated: contest._id },
    });

    return { registration, contest };
  }

  // Get all participants for a contest
  async getParticipants(contestId) {
    const registrations = await Registration.find({ contest: contestId })
      .populate('user', 'username displayName rating')
      .sort('-totalScore penaltyTime')
      .lean();

    return registrations;
  }

  // Check if user is registered for a contest
  async isUserRegistered(contestId, userId) {
    const registration = await Registration.findOne({
      user: userId,
      contest: contestId,
    });

    return !!registration;
  }

  // Get user's registration for a contest
  async getUserRegistration(contestId, userId) {
    const registration = await Registration.findOne({
      user: userId,
      contest: contestId,
    });

    if (!registration) {
      throw ApiError.notFound('You are not registered for this contest');
    }

    return registration;
  }

  // Get contests created by a user
  async getMyContests(userId) {
    const created = await Contest.find({ creator: userId })
      .sort('-createdAt')
      .lean();

    const participating = await Registration.find({ user: userId })
      .populate({
        path: 'contest',
        populate: { path: 'creator', select: 'username displayName' },
      })
      .sort('-registeredAt')
      .lean();

    return {
      created,
      participating: participating.map((r) => ({
        ...r.contest,
        registration: {
          status: r.status,
          totalScore: r.totalScore,
          isFlagged: r.isFlagged,
        },
      })),
    };
  }
}

module.exports = new ContestService();