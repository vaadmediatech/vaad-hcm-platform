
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

    } catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
}

startServer();
