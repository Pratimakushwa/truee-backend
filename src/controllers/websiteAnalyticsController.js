const {
  analyticsClient,
  ga4PropertyId
} = require('../config/googleAnalytics');

const cache = new Map();
const pending = new Map();

const property = `properties/${ga4PropertyId}`;
const options = { timeout: 30000 };

const webOnly = {
  filter: {
    fieldName: 'platform',
    stringFilter: {
      matchType: 'EXACT',
      value: 'web'
    }
  }
};

const metrics = [
  'activeUsers',
  'sessions',
  'screenPageViews',
  'engagementRate'
];

const value = (row, index) =>
  Number(row?.metricValues?.[index]?.value || 0);

const dimension = (row, index = 0) =>
  row?.dimensionValues?.[index]?.value || '(not set)';

const rows = report => report.rows || [];

async function cached(key, ttl, work) {
  const existing = cache.get(key);

  if (existing && Date.now() - existing.time < ttl) {
    return existing.data;
  }

  if (pending.has(key)) {
    return pending.get(key);
  }

  const request = work()
    .then(data => {
      cache.set(key, {
        time: Date.now(),
        data
      });

      return data;
    })
    .finally(() => pending.delete(key));

  pending.set(key, request);

  return request;
}

function propertyDate(timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const part = name =>
    parts.find(item => item.type === name).value;

  return `${part('year')}-${part('month')}-${part('day')}`;
}

function daysEnding(endDate, count) {
  const end = new Date(`${endDate}T12:00:00Z`);

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(end);

    date.setUTCDate(
      date.getUTCDate() - count + index + 1
    );

    return date.toISOString().slice(0, 10);
  });
}

function reportNotices(reports) {
  const notices = new Set();

  for (const report of reports) {
    const meta = report.metadata || {};

    if (meta.subjectToThresholding) {
      notices.add(
        'Google may withhold some rows because of privacy thresholds.'
      );
    }

    if (meta.samplingMetadatas?.length) {
      notices.add(
        'Google has sampled part of these reports.'
      );
    }

    if (meta.dataLossFromOtherRow) {
      notices.add(
        'Some dimension values are grouped into the (other) row by Google.'
      );
    }

    if (meta.emptyReason) {
      notices.add(
        'Google returned an empty report for at least one section.'
      );
    }
  }

  return [...notices];
}

function errorResponse(res, error) {
  const code = String(error.code || 'UNKNOWN');

  console.error(
    'GA4 report request failed. Code:',
    code
  );

  let message =
    'Google Analytics could not return this report. Check the backend connection and try again.';

  if (code === '7' || code === 'PERMISSION_DENIED') {
    message =
      'GA4 reporting access was denied. Check property access and API enablement.';
  } else if (
    code === '8' ||
    code === 'RESOURCE_EXHAUSTED'
  ) {
    message =
      'GA4 reporting quota is temporarily exhausted. Try again later.';
  } else if (code === 'ENOENT') {
    message =
      'The Google Analytics key file was not found on the backend.';
  }

  return res.status(503).json({
    success: false,
    message
  });
}

exports.getWebsiteAnalytics = async (req, res) => {
  res.set('Cache-Control', 'no-store');

  const raw =
    req.query.days === undefined
      ? '28'
      : req.query.days;

  if (
    typeof raw !== 'string' ||
    !['7', '28', '90'].includes(raw)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Choose a 7, 28 or 90 day period.'
    });
  }

  const days = Number(raw);

  try {
    const data = await cached(
      `reports-${days}`,
      60000,
      async () => {
        const dateRanges = [
          {
            startDate: `${days - 1}daysAgo`,
            endDate: 'today'
          }
        ];

        const run = async report => {
          const [result] =
            await analyticsClient.runReport(
              {
                property,
                dateRanges,
                dimensionFilter: webOnly,
                ...report
              },
              options
            );

          return result;
        };

        const [
          summary,
          daily,
          channel,
          country,
          device,
          page
        ] = await Promise.all([
          run({
            metrics: metrics.map(name => ({ name }))
          }),

          run({
            dimensions: [{ name: 'date' }],
            metrics: metrics.map(name => ({ name })),
            orderBys: [
              {
                dimension: {
                  dimensionName: 'date'
                }
              }
            ],
            limit: 100
          }),

          run({
            dimensions: [
              { name: 'sessionDefaultChannelGroup' }
            ],
            metrics: [{ name: 'sessions' }],
            orderBys: [
              {
                metric: {
                  metricName: 'sessions'
                },
                desc: true
              }
            ],
            limit: 100
          }),

          run({
            dimensions: [{ name: 'country' }],
            metrics: [{ name: 'activeUsers' }],
            orderBys: [
              {
                metric: {
                  metricName: 'activeUsers'
                },
                desc: true
              }
            ],
            limit: 5
          }),

          run({
            dimensions: [{ name: 'deviceCategory' }],
            metrics: [{ name: 'sessions' }],
            orderBys: [
              {
                metric: {
                  metricName: 'sessions'
                },
                desc: true
              }
            ],
            limit: 100
          }),

          run({
            dimensions: [
              { name: 'pageTitle' },
              { name: 'pagePath' }
            ],
            metrics: [{ name: 'screenPageViews' }],
            orderBys: [
              {
                metric: {
                  metricName: 'screenPageViews'
                },
                desc: true
              }
            ],
            limit: 5
          })
        ]);

        const timeZone =
          summary.metadata?.timeZone ||
          daily.metadata?.timeZone ||
          'UTC';

        const dates = daysEnding(
          propertyDate(timeZone),
          days
        );

        const first = rows(summary)[0];

        const totals = {
          users: value(first, 0),
          sessions: value(first, 1),
          views: value(first, 2),
          engagement: value(first, 3) * 100
        };

        const returnedDaily = rows(daily).map(row => {
          const rawDate = dimension(row);

          return {
            date:
              `${rawDate.slice(0, 4)}-` +
              `${rawDate.slice(4, 6)}-` +
              `${rawDate.slice(6, 8)}`,
            users: value(row, 0),
            sessions: value(row, 1),
            views: value(row, 2),
            engagement: value(row, 3) * 100
          };
        });

        const byDate = new Map(
          returnedDaily.map(row => [row.date, row])
        );

        const restrictedDaily =
          daily.metadata?.subjectToThresholding ||
          daily.metadata?.emptyReason;

        const dailyRows = restrictedDaily
          ? returnedDaily
          : dates.map(
              date =>
                byDate.get(date) || {
                  date,
                  users: 0,
                  sessions: 0,
                  views: 0,
                  engagement: 0
                }
            );

        const shares = report => {
          const total = rows(report).reduce(
            (sum, row) => sum + value(row, 0),
            0
          );

          return rows(report).map(row => ({
            name: dimension(row),
            sessions: value(row, 0),
            percentage: total
              ? (value(row, 0) / total) * 100
              : 0
          }));
        };

        return {
          propertyId: ga4PropertyId,

          period: {
            days,
            startDate: dates[0],
            endDate: dates[dates.length - 1],
            timeZone
          },

          summary: totals,
          daily: dailyRows,
          channels: shares(channel),

          countries: rows(country).map(row => ({
            name: dimension(row),
            users: value(row, 0)
          })),

          devices: shares(device),

          pages: rows(page).map(row => ({
            title: dimension(row),
            path: dimension(row, 1),
            views: value(row, 0),
            percentage: totals.views
              ? (value(row, 0) / totals.views) * 100
              : 0
          })),

          notices: reportNotices([
            summary,
            daily,
            channel,
            country,
            device,
            page
          ]),

          updatedAt: new Date().toISOString()
        };
      }
    );

    return res.json({
      success: true,
      data
    });
  } catch (error) {
    return errorResponse(res, error);
  }
};

exports.getWebsiteRealtime = async (req, res) => {
  res.set('Cache-Control', 'no-store');

  try {
    const data = await cached(
      'realtime',
      30000,
      async () => {
        const request = {
          property,
          dimensionFilter: webOnly,
          minuteRanges: [
            {
              startMinutesAgo: 29,
              endMinutesAgo: 0
            }
          ],
          metrics: [{ name: 'activeUsers' }]
        };

        const [[total], [byMinute]] =
          await Promise.all([
            analyticsClient.runRealtimeReport(
              request,
              options
            ),

            analyticsClient.runRealtimeReport(
              {
                ...request,
                dimensions: [
                  { name: 'minutesAgo' }
                ],
                limit: 30
              },
              options
            )
          ]);

        const minuteMap = new Map(
          rows(byMinute).map(row => [
            Number(dimension(row)),
            value(row, 0)
          ])
        );

        return {
          users: value(rows(total)[0], 0),

          minutes: Array.from(
            { length: 30 },
            (_, index) => ({
              minutesAgo: 29 - index,
              users: minuteMap.get(29 - index) || 0
            })
          ),

          updatedAt: new Date().toISOString()
        };
      }
    );

    return res.json({
      success: true,
      data
    });
  } catch (error) {
    return errorResponse(res, error);
  }
};