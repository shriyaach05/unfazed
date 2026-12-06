const mongoose = require('mongoose');
const { DateTime } = require('luxon');
const Payment = require('../models/Payment');
const Session = require('../models/Session');
const Client = require('../models/Client');
const Availability = require('../models/Availability');
const { canAccess, describeBlock } = require('../services/entitlementService');
const { sendUpgradeRequired } = require('../middleware/entitlementMiddleware');

const HARD_MAX_MONTHS = 24;
const pct = (x) => Math.round(x * 1000) / 10; // 0.1234 -> 12.3

exports.overview = async (req, res, next) => {
  try {
    const therapist = new mongoose.Types.ObjectId(req.therapistId);

    // Gated feature #1: how many months of history the plan allows
    const depth = await canAccess(req.therapistId, 'analyticsMonths');
    if (!depth.allowed) return sendUpgradeRequired(res, depth);
    const maxMonths = depth.limit === null ? HARD_MAX_MONTHS : Math.min(depth.limit, HARD_MAX_MONTHS);
    const requested = Math.min(Math.max(parseInt(req.query.months, 10) || 3, 1), HARD_MAX_MONTHS);
    const months = Math.min(requested, maxMonths); // clamped on the server, so ?months=12 can't bypass the plan

    // Months are cut in the therapist's own timezone
    const avail = await Availability.findOne({ therapist }).select('timezone');
    const tz = avail?.timezone || 'Asia/Kolkata';
    const now = DateTime.now().setZone(tz);
    const start = now.startOf('month').minus({ months: months - 1 });
    const monthKeys = Array.from({ length: months }, (_, i) => start.plus({ months: i }).toFormat('yyyy-MM'));
    const last30 = now.minus({ days: 30 }).toJSDate();

    // 1) Revenue: ONE pass over payments, two outputs via $facet (monthly trend + overall totals)
    const [rev] = await Payment.aggregate([
      { $match: { therapist, status: 'captured', paidAt: { $gte: start.toJSDate() } } },
      {
        $facet: {
          trend: [
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m', date: '$paidAt', timezone: tz } },
                gross: { $sum: '$amount' },
                net: { $sum: '$netAmount' },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
          totals: [{ $group: { _id: null, gross: { $sum: '$amount' }, net: { $sum: '$netAmount' }, count: { $sum: 1 } } }],
        },
      },
    ]);
    const byMonth = new Map(rev.trend.map((r) => [r._id, r]));
    const revenueTrend = monthKeys.map((m) => ({
      month: m,
      gross: byMonth.get(m)?.gross || 0,
      net: byMonth.get(m)?.net || 0,
      count: byMonth.get(m)?.count || 0,
    }));
    const totals = rev.totals[0] || { gross: 0, net: 0, count: 0 };

    // 2) Clients: counts per status, plus distinct clients seen in the last 30 days
    const [statusRows, seenRows] = await Promise.all([
      Client.aggregate([{ $match: { therapist } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Session.aggregate([
        { $match: { therapist, status: { $in: ['confirmed', 'completed', 'no_show'] }, startTime: { $gte: last30, $lte: now.toJSDate() } } },
        { $group: { _id: '$client' } },
        { $count: 'n' },
      ]),
    ]);
    const status = Object.fromEntries(statusRows.map((r) => [r._id, r.count]));

    // 3) No-show rate: gated feature #2 (the section is locked, not an error, so the page still loads)
    const gate = await canAccess(req.therapistId, 'noShowAnalytics');
    let noShow;
    if (!gate.allowed) {
      noShow = { locked: true, message: describeBlock(gate), upgradeTo: gate.upgradeTo };
    } else {
      const [ns] = await Session.aggregate([
        { $match: { therapist, status: { $in: ['completed', 'no_show'] }, startTime: { $gte: start.toJSDate(), $lte: now.toJSDate() } } },
        {
          $facet: {
            totals: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
            trend: [
              {
                $group: {
                  _id: { $dateToString: { format: '%Y-%m', date: '$startTime', timezone: tz } },
                  completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
                  noShow: { $sum: { $cond: [{ $eq: ['$status', 'no_show'] }, 1, 0] } },
                },
              },
              {
                $addFields: {
                  rate: {
                    $cond: [
                      { $gt: [{ $add: ['$completed', '$noShow'] }, 0] },
                      { $divide: ['$noShow', { $add: ['$completed', '$noShow'] }] },
                      0,
                    ],
                  },
                },
              },
              { $sort: { _id: 1 } },
            ],
          },
        },
      ]);
      const t = Object.fromEntries(ns.totals.map((r) => [r._id, r.count]));
      const completed = t.completed || 0;
      const missed = t.no_show || 0;
      const trendMap = new Map(ns.trend.map((r) => [r._id, r]));
      noShow = {
        locked: false,
        completed,
        noShow: missed,
        ratePercent: completed + missed ? pct(missed / (completed + missed)) : 0,
        trend: monthKeys.map((m) => {
          const r = trendMap.get(m);
          return { month: m, ratePercent: r ? pct(r.rate) : null, completed: r?.completed || 0, noShow: r?.noShow || 0 };
        }),
      };
    }

    res.json({
      plan: depth.tier.name,
      range: { months, maxMonths },
      revenue: { trend: revenueTrend, totals },
      clients: {
        active: status.active || 0,
        inactive: status.inactive || 0,
        archived: status.archived || 0,
        seenLast30Days: seenRows[0]?.n || 0,
      },
      noShow,
    });
  } catch (err) {
    next(err);
  }
};