import PersonDocuments from "@/features/documents/components/person/PersonDocuments";
import type { Employee } from "@/features/employees/types/employee.types";

interface EmployeeDocumentsProps {
  employee: Employee;
}

const EmployeeDocuments = ({ employee }: EmployeeDocumentsProps) => (
  <PersonDocuments
    employee={{
      id: employee.id,
      firstName: employee.personal.first_name,
      lastName: employee.personal.last_name,
      avatarUrl: employee.avatar_url,
    }}
  />
);

export default EmployeeDocuments;
