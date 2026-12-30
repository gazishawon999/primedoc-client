import DashboardGuard from "@/components/dashboard/DashboardGuard";
import AiHealthAssistant from "@/components/ai/AiHealthAssistant";

export const metadata = {
  title: "AI Health Assistant",
  description:
    "Describe your symptoms for general health information and a suggested department. Not a diagnosis — always consult a healthcare professional.",
};

export default function AiAssistantPage() {
  return (
    <DashboardGuard allowedRoles={["patient"]}>
      <AiHealthAssistant />
    </DashboardGuard>
  );
}
