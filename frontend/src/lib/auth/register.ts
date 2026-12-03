import { createClient } from "@/lib/supabase/client";

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

export async function registerUser({
  name,
  email,
  password,
}: RegisterInput) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name,
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}