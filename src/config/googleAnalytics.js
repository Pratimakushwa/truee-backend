const path = require('path');
const {
  BetaAnalyticsDataClient
} = require('@google-analytics/data');

const ga4PropertyId = '569261802';

const analyticsClient = new BetaAnalyticsDataClient({
  keyFilename: path.resolve(
    __dirname,
    '../../secrets/google-analytics.json'
  )
});

module.exports = {
  analyticsClient,
  ga4PropertyId
};

// Test only when this file is run directly.
if (require.main === module) {
  async function testConnection() {
    try {
      const [report] = await analyticsClient.runReport(
        {
          property: `properties/${ga4PropertyId}`,
          dateRanges: [
            {
              startDate: '7daysAgo',
              endDate: 'today'
            }
          ],
          metrics: [
            {
              name: 'activeUsers'
            }
          ]
        },
        {
          timeout: 30000
        }
      );

      console.log('GA4 connection successful');
      console.log('Property:', ga4PropertyId);

      console.log(
        'Active users:',
        report.rows?.[0]?.metricValues?.[0]?.value || '0'
      );
    } catch (error) {
      console.error('GA4 connection failed');
      console.error('Code:', error.code || 'UNKNOWN');
      console.error('Message:', error.message);

      process.exitCode = 1;
    } finally {
      await analyticsClient.close();
    }
  }

  testConnection().catch(() => {
    console.error('GA4 test could not finish.');
    process.exitCode = 1;
  });
}