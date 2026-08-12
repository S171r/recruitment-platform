const mongoose = require('mongoose');

// We will run the aggregation steps directly to see if any of them fails or throws an error.
const MONGODB_URI = 'mongodb+srv://Sagar:Sagar104@cluster0.gpkrji8.mongodb.net/recruitment_platform?retryWrites=true&w=majority&appName=Cluster0';

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const Candidate = mongoose.model('Candidate', new mongoose.Schema({}, { strict: false }), 'candidates');
  const Email = mongoose.model('Email', new mongoose.Schema({}, { strict: false }), 'emails');
  const Interview = mongoose.model('Interview', new mongoose.Schema({}, { strict: false }), 'interviews');
  const ActivityLog = mongoose.model('ActivityLog', new mongoose.Schema({}, { strict: false }), 'activitylogs');

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  console.log('Running aggregation 1: totalCandidates...');
  const totalCandidates = await Candidate.countDocuments({ isActive: { $ne: false }, isDuplicate: { $ne: true } });
  console.log('totalCandidates:', totalCandidates);

  console.log('Running aggregation 2: todayApplications...');
  const todayApplications = await Candidate.countDocuments({
    isActive: { $ne: false },
    isDuplicate: { $ne: true },
    $or: [
      { createdAt: { $gte: startOfDay } },
      { createdAt: { $gte: startOfDay.toISOString() } },
      { receivedAt: { $gte: startOfDay } },
      { receivedAt: { $gte: startOfDay.toISOString() } }
    ]
  });
  console.log('todayApplications:', todayApplications);

  console.log('Running aggregation 3: techDistribution...');
  try {
    const techDistribution = await Candidate.aggregate([
      { $match: { isActive: { $ne: false }, isDuplicate: { $ne: true } } },
      {
        $group: {
          _id: { $ifNull: ['$technologyCategory', { $ifNull: ['$category', 'Other'] }] },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);
    console.log('techDistribution:', techDistribution);
  } catch (err) {
    console.error('Error in techDistribution aggregation:', err);
  }

  console.log('Running aggregation 4: monthlyTrend...');
  try {
    const monthlyTrend = await Candidate.aggregate([
      {
        $project: {
          isActive: 1,
          isDuplicate: 1,
          status: 1,
          date: { $toDate: { $ifNull: ['$createdAt', { $ifNull: ['$receivedAt', '$_id'] }] } }
        }
      },
      { $match: { isActive: { $ne: false }, isDuplicate: { $ne: true }, $or: [ { date: { $gte: sixMonthsAgo } }, { date: { $gte: sixMonthsAgo.toISOString() } } ] } },
      {
        $group: {
          _id: { year: { $year: '$date' }, month: { $month: '$date' } },
          total: { $sum: 1 },
          shortlisted: { $sum: { $cond: [{ $in: ['$status', ['SHORTLISTED', 'Shortlisted']] }, 1, 0] } },
          hired: { $sum: { $cond: [{ $in: ['$status', ['HIRED', 'Hired']] }, 1, 0] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);
    console.log('monthlyTrend:', monthlyTrend);
  } catch (err) {
    console.error('Error in monthlyTrend aggregation:', err);
  }

  console.log('Running aggregation 5: statusDistribution...');
  try {
    const statusDistribution = await Candidate.aggregate([
      { $match: { isActive: { $ne: false }, isDuplicate: { $ne: true } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    console.log('statusDistribution:', statusDistribution);
  } catch (err) {
    console.error('Error in statusDistribution aggregation:', err);
  }

  await mongoose.disconnect();
}

run().catch(console.error);
