import { useSearchParams } from "react-router-dom";
import PersonDocuments from "@/features/documents/components/person/PersonDocuments";

const MyDocumentsPage = () => {
  const [params, setParams] = useSearchParams();

  const setOpenId = (id: string | null) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set("doc", id);
      else next.delete("doc");
      return next;
    });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">My documents</h1>
        <p className="mt-1 text-sm text-slate-500">Keep your employment documents up to date. HR reviews each upload.</p>
      </header>
      <PersonDocuments openDocumentId={params.get("doc")} onOpenDocumentChange={setOpenId} />
    </div>
  );
};

export default MyDocumentsPage;
