import ComingSoon from "@/components/shared/ComingSoon";

export const metadata = {
  title: "Login",
  description: "Sign in to your PrimeDoc account. Authentication arrives in the next frontend phase.",
};

export default function LoginPage() {
  return (
    <ComingSoon
      title="Login to PrimeDoc"
      description="Sign-in with email, password, and Google is coming in the next phase. Patient, doctor, and admin accounts will each land in their own role-based dashboard."
    />
  );
}
