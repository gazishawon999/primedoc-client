import ComingSoon from "@/components/shared/ComingSoon";

export const metadata = {
  title: "Get Started",
  description:
    "Create your PrimeDoc account as a patient or doctor. Registration arrives in the next frontend phase.",
};

export default function RegisterPage() {
  return (
    <ComingSoon
      title="Create your PrimeDoc account"
      description="Registration for patients and doctors is coming in the next phase, together with secure sign-in and role-based dashboards."
    />
  );
}
