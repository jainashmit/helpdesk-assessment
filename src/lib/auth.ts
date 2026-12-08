import { type User, UserRole } from "@prisma/client";

import { auth0 } from "@/lib/auth0";
import { db } from "@/lib/db";
import { ApiError, forbiddenError, unauthenticatedError } from "@/lib/errors";

export async function getCurrentUser(): Promise<User | null> {
  const session = await auth0.getSession();

  if (!session) {
    return null;
  }

  const auth0User = session.user;
  const auth0Id = auth0User.sub;
  const email = auth0User.email;

  if (!auth0Id || !email) {
    throw new ApiError(
      401,
      "INVALID_AUTH_PROFILE",
      "The authenticated profile is missing a user ID or email address.",
    );
  }

  const name = auth0User.name?.trim() || email;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const initialRole =
    adminEmail && email.trim().toLowerCase() === adminEmail
      ? UserRole.ADMIN
      : UserRole.EMPLOYEE;

  const user = await db.user.upsert({
    where: { auth0Id },
    update: { name },
    create: {
      auth0Id,
      email,
      name,
      role: initialRole,
    },
  });

  if (!user.isActive) {
    throw new ApiError(403, "USER_INACTIVE", "Your helpdesk account is inactive.");
  }

  return user;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();

  if (!user) {
    throw unauthenticatedError();
  }

  return user;
}

export async function requireRole(...roles: UserRole[]): Promise<User> {
  const user = await requireUser();

  if (!roles.includes(user.role)) {
    throw forbiddenError("Your role is not allowed to perform this action.");
  }

  return user;
}
