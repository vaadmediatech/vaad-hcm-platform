import LoginPage from "@/pages/auth/LoginPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/auth/ResetPasswordPage";
import NotFound from "@/pages/NotFound";
import { Navigate, Route, Routes } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import RoleRoute from "./RoleRoute";
import DashboardLayout from "@/layouts/DashboardLayouts";

import AdminDashboard from "@/pages/dashboard/AdminDashboard";
import HRdashboard from "@/pages/dashboard/HRdashboard";
import ManagerDashboard from "@/pages/dashboard/ManagerDashboard";
import EmployeeDashboard from "@/pages/dashboard/EmployeeDashboard";

import EmployeePage from "@/pages/EmployeePage";
import EmployeeDetailsPage from "@/pages/EmployeeDetailsPage";
import DepartmentPage from "@/pages/DepartmentPage";
import LeavePage from "@/pages/LeavePage";
import DocumentPage from "@/pages/DocumentPage";

import SettingsPage from "@/pages/settings/SettingsPage";

import { useAuthStore } from "@/store/auth.store";
import { getDashboardRoute } from "@/utils/getDashboardRoute";
import MyDocumentsPage from "@/pages/MyDocumentsPage";
import MyPayslipsPage from "@/pages/MyPayslipsPage";
import DepartmentDetailsPage from "@/pages/DepartmentDetailsPage";
import MyProfile from "@/pages/MyProfile";
import EmployeeLeavePage from "@/pages/EmployeeLeavePage";
import ProfileSettings from "@/pages/settings/ProfileSettings";
import OrganizationSettings from "@/pages/settings/OrganizationSettings";
import NotificationSettings from "@/pages/settings/NotificationSettings";
import SecuritySettings from "@/pages/settings/SecuritySettings";
import IntegrationsSettings from "@/pages/settings/IntegrationsSettings";
import OnboardingPage from "@/pages/OnboardingPage";
import NotificationPage from "@/pages/NotificationPage";
import PayrollPage from "@/pages/PayrollPage";

export const AppRoutes = () => {
   const token = useAuthStore((state) => state.token);
   const user = useAuthStore((state) => state.user);

   return (
      <Routes>
         <Route
            path="/"
            element={
               token && user ? (
                  <Navigate to={getDashboardRoute(user.role)} replace />
               ) : (
                  <Navigate to="/login" replace />
               )
            }
         />

         <Route path="/login" element={<LoginPage />} />
         <Route path="/forgot-password" element={<ForgotPasswordPage />} />
         <Route path="/reset-password" element={<ResetPasswordPage />} />

         <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>

               {/* Everyone: their own checklist. Managers and admin/HR get extra tabs. */}
               <Route path="/onboarding" element={<OnboardingPage />} />

               <Route element={<RoleRoute allowedRoles={["admin"]} />}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
               </Route>

               <Route element={<RoleRoute allowedRoles={["admin", "hr"]} />}>
                  <Route path="/departments" element={<DepartmentPage />} />
                  <Route path="/documents" element={<DocumentPage />} />
                  <Route path="/payroll" element={<PayrollPage />} />    
               </Route>

               <Route element={<RoleRoute allowedRoles={["admin", "hr", "manager"]} />}>
                  <Route path="/employees" element={<EmployeePage />} />
                  <Route path="/employees/:employeeId" element={<EmployeeDetailsPage />} />
                  <Route path="/leave" element={<LeavePage />} />
                  <Route path="/departments/:departmentId" element={<DepartmentDetailsPage />} />
               </Route>

               {/* EVERYONE: own documents */}
               <Route
                  element={
                     <RoleRoute allowedRoles={["admin", "hr", "manager", "employee"]} />
                  }
               >
                  <Route path="/my-documents" element={<MyDocumentsPage />} />
                  <Route path="/my-payslips" element={<MyPayslipsPage />} />
               
               </Route>

               <Route element={<RoleRoute allowedRoles={["admin", "hr", "manager", "employee"]} />}>
                   <Route path="/settings" element={<SettingsPage />}>
                     <Route index element={<ProfileSettings />} />
                     <Route path="profile" element={<ProfileSettings />} />
                     <Route path="organization" element={<OrganizationSettings />} />
                     <Route path="notifications" element={<NotificationSettings />} />
                     <Route path="security" element={<SecuritySettings />} />
                     {/* Server status and test email: admin and HR only (also enforced by the API). */}
                     <Route element={<RoleRoute allowedRoles={["admin", "hr"]} />}>
                        <Route path="integrations" element={<IntegrationsSettings />} />
                     </Route>
                  </Route>
                  <Route path="/profile" element={<MyProfile />} />
                  <Route path="/notifications" element={<NotificationPage />} />
               </Route>

               <Route element={<RoleRoute allowedRoles={["hr"]} />}>
                  <Route path="/hr/dashboard" element={<HRdashboard />} />
               </Route>

               <Route element={<RoleRoute allowedRoles={["manager"]} />}>
                  <Route path="/manager/dashboard" element={<ManagerDashboard />} />
               </Route>

               <Route element={<RoleRoute allowedRoles={["employee"]} />}>
                  <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
                  <Route path="/my-leave" element={<EmployeeLeavePage />} />
               </Route>

            </Route>
         </Route>

         <Route path="/not-found" element={<NotFound />} />
         <Route path="/unauthorized" element={<NotFound />} />
         <Route path="*" element={<NotFound />} />
      </Routes>
   );
};