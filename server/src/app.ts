import express from 'express';
import cors from 'cors';
import authRouter from './modules/auth/auth.route.ts';
import employeeRouter from './modules/employees/employee.route.ts';
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./docs/swagger.ts";
import { errorHandler } from './middlewares/errorHandler.ts';
import leaveRouter from './modules/leave/leave.route.ts';
import dashboardRouter from './modules/dashboard/dashboard.route.ts';
import departmentRouter from './modules/department/department.route.ts';
import locationRouter from './modules/location/location.route.ts';
import settingRouter from './modules/settings/settings.route.ts';
import documentRouter from './modules/documents/document.route.ts';
import salaryRouter from './modules/salary/salary.routes.ts';
import onboardingRouter from './modules/onboarding/onboarding.routes.ts';
import notificationRouter from './modules/notifications/notification.route.ts';
import payrollRouter from './modules/payroll/payroll.routes.ts';
import payslipsRouter from './modules/payslips/payslips.route.ts';

const app = express();

// The API runs behind a reverse proxy (nginx / load balancer), so read the
// real client IP from X-Forwarded-For — but only when the request comes from
// a loopback or private-network proxy, so public clients can't spoof it.
// Override with TRUST_PROXY (e.g. "1" for one hop) if your setup differs.
app.set('trust proxy', process.env.TRUST_PROXY || 'loopback, linklocal, uniquelocal');


const allowedOrigins = [
  process.env.CLIENT_URL?.trim().replace(/\/$/, ''),
  ...(process.env.NODE_ENV !== 'production'
    ? ['http://localhost:8080', 'http://127.0.0.1:8080']
    : []),
].filter((origin): origin is string => Boolean(origin));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      
      return callback(new Error(`CORS blocked: ${origin}`));
    },
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    optionsSuccessStatus: 204,
  }),
);

app.use(express.json())
app.use(express.urlencoded({ extended: true }));


app.use('/api/auth', authRouter)
app.use('/api/employees', employeeRouter)
app.use('/api/leaves', leaveRouter)
app.use('/api/documents', documentRouter)
app.use('/api/dashboard' , dashboardRouter)
app.use('/api/departments' , departmentRouter)
app.use('/api/locations' , locationRouter)
app.use('/api/settings' , settingRouter)
app.use("/api/salaries", salaryRouter);
app.use("/api/onboarding", onboardingRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/payrolls", payrollRouter);
app.use("/api/payslips", payslipsRouter);


app.get("/api-docs.json", (_req, res) => { res.json(swaggerSpec); });
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: "VAAD HR API",
  swaggerOptions: { persistAuthorization: true, docExpansion: "none" },
}));

app.get('/', (_req, res) => {
    res.send('Api is working perfectly');
})

app.use(errorHandler)

export default app;