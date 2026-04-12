"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";

export function AuthPage() {
  const router = useRouter();
  const { login, signup } = useAuth();
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isSignup) {
        // Signup validation
        if (!formData.name.trim()) {
          throw new Error("Name is required");
        }
        if (formData.password !== formData.confirmPassword) {
          throw new Error("Passwords do not match");
        }
        if (formData.password.length < 6) {
          throw new Error("Password must be at least 6 characters");
        }

        await signup(formData.name, formData.phone, formData.password);
      } else {
        // Login validation
        if (!formData.phone.trim()) {
          throw new Error("Phone number is required");
        }
        if (!formData.password.trim()) {
          throw new Error("Password is required");
        }

        await login(formData.phone, formData.password);
      }

      // Redirect to main app after successful auth
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <div className="space-y-6 p-6 sm:p-8">
          {/* Header */}
          <div className="space-y-2 text-center">
            <div className="flex justify-center">
              <div className="flex size-16 items-center justify-center rounded-xl bg-primary">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="size-8 text-primary-foreground">
                  <path d="M12 1v6m0 6v6M8 7h8m-8 6h8M4 7h2m-2 6h2m16 0h-2m2-6h-2" />
                </svg>
              </div>
            </div>
            <h1 className="text-2xl font-bold">VoiceBridge Chat</h1>
            <p className="text-sm text-muted-foreground">
              {isSignup ? "Create your account" : "Welcome back"}
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={handleChange}
                  disabled={loading}
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                placeholder="+91-98765-43210"
                value={formData.phone}
                onChange={handleChange}
                disabled={loading}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                disabled={loading}
                required
              />
            </div>

            {isSignup && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  disabled={loading}
                  required
                />
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={loading}
              size="lg">
              {loading ? (
                <>
                  <Spinner className="mr-2 size-4" />
                  {isSignup ? "Creating account..." : "Logging in..."}
                </>
              ) : isSignup ? (
                "Sign Up"
              ) : (
                "Log In"
              )}
            </Button>
          </form>

          {/* Toggle Auth Mode */}
          <div className="text-center text-sm">
            <span className="text-muted-foreground">
              {isSignup ? "Already have an account? " : "Don't have an account? "}
            </span>
            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
                setFormData({
                  name: "",
                  phone: "",
                  password: "",
                  confirmPassword: "",
                });
              }}
              className="font-semibold text-primary hover:underline">
              {isSignup ? "Log In" : "Sign Up"}
            </button>
          </div>

          {/* Demo Info */}
          <div className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground mb-1">Demo Users (India):</p>
            <p>Phone: +91-98765-43210 | Password: password123</p>
            <p>Phone: +91-98765-43211 | Password: password123</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
