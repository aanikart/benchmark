import { cloudClient } from "./client";
export function validateCredentials(
  email: string,
  password: string,
  creating = false,
) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    throw new Error("Enter a valid email address.");
  if (!password || (creating && password.length < 8))
    throw new Error(
      creating
        ? "Choose a password with at least 8 characters."
        : "Enter your password.",
    );
  return { email: email.trim(), password };
}
export async function authenticate(
  email: string,
  password: string,
  creating = false,
) {
  const credentials = validateCredentials(email, password, creating);
  const client = cloudClient();
  if (!client)
    throw new Error(
      "Cloud backup is not configured. Your journal still works on this device.",
    );
  if (creating) {
    const { data, error } = await client.auth.signUp(credentials);
    if (error)
      throw new Error(
        "Could not create an account. Check your details and connection, or sign in if you already have an account.",
      );
    return data.session
      ? "Account ready. Choose a note to back up."
      : "Check your email to confirm your account, then return here to sign in. No notes have been uploaded.";
  }
  const { error } = await client.auth.signInWithPassword(credentials);
  if (error)
    throw new Error(
      "Could not sign in. Check your details, email confirmation, and connection.",
    );
  return "Signed in. Choose a note to back up.";
}
