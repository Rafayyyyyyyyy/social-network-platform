import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { signup } from "../lib/authApi";
import AuthLayout from "../components/AuthLayout";

export default function Signup() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [form, setForm] = useState({ email: "", username: "", displayName: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function update(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const { accessToken, user } = await signup(form);
      setAuth(accessToken, user);
      navigate("/");
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "Something went wrong. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const fields: Array<{ key: keyof typeof form; label: string; type: string; placeholder: string }> = [
    { key: "displayName", label: "Display name", type: "text", placeholder: "Jane Doe" },
    { key: "username", label: "Username", type: "text", placeholder: "janedoe" },
    { key: "email", label: "Email", type: "email", placeholder: "you@example.com" },
    { key: "password", label: "Password", type: "password", placeholder: "At least 8 characters" },
  ];

  return (
    <AuthLayout title="Join Thread" subtitle="Start following the conversations that matter to you.">
      <form onSubmit={handleSubmit} className="space-y-4">
        {fields.map((field) => (
          <div key={field.key}>
            <label htmlFor={field.key} className="block text-sm text-text-muted mb-1.5">
              {field.label}
            </label>
            <input
              id={field.key}
              type={field.type}
              required
              value={form[field.key]}
              onChange={update(field.key)}
              className="w-full px-3 py-2.5 rounded-md bg-surface-alt border border-surface-alt text-text-primary placeholder:text-text-muted/50 focus:border-accent outline-none transition-colors"
              placeholder={field.placeholder}
            />
          </div>
        ))}

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-2.5 rounded-md bg-accent hover:bg-accent-hover text-bg font-medium transition-colors disabled:opacity-60"
        >
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-sm text-text-muted text-center">
        Already have an account?{" "}
        <Link to="/login" className="text-accent hover:text-accent-hover">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
