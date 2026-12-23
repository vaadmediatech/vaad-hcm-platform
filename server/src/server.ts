
import './config/env.ts';

import app from './app.ts';
import db from './config/db.ts';
import prisma from './config/prisma.ts';

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

async function startServer() {
    try {
        await db.query('SELECT 1');
        console.log('PostgreSQL connected successfully');

        await prisma.$connect();
        console.log('Prisma connected successfully');

        app.listen(PORT, HOST, () => {
            console.log(`Server is running on port ${PORT}`);
        });

        // Register scheduled jobs (importing a job file schedules it).
        // Set ENABLE_CRON_JOBS=false on extra instances so jobs run once.
        if (process.env.ENABLE_CRON_JOBS !== 'false') {
            await import('./jobs/leaveBalance.job.ts');
            await import('./jobs/leaveDays.job.ts');
            await import('./jobs/documentExpiry.job.ts');
            await import('./jobs/contractExpiry.job.ts');
            await import('./jobs/onboardingReminder.job.ts');
            await import('./jobs/authCleanup.job.ts');
            console.log('Scheduled jobs registered');
        }

    } catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
}

startServer();
