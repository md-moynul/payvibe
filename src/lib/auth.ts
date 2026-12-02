import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "./db";
import {
  IP_RATE_LIMIT_WINDOW_MS,
  checkAndIncrementIpRateLimit,
  clearLoginLockoutIfUnlocked,
  getClientIpFromRequest,
  getRemainingSeconds,
  isTrustedProxyConfigured,
  recordFailedLoginAttempt,
} from "./login-security";
import { UserRole } from "@/types/auth.type";

class IpRateLimitError extends CredentialsSignin {
  constructor(remainingSeconds: number) {
    super("Too many login attempts from this IP.");
    this.code = `ip_rate_limited:${remainingSeconds}`;
  }
}

function normalizeRole(rawRole: unknown): UserRole {
  const normalized =
    typeof rawRole === "string"
      ? rawRole.trim().toLowerCase().replace(/\s+/g, "-")
      : "";

  if (normalized === "admin") return "admin";
  if (normalized === "bank-staff" || normalized === "staff") {
    return "bank-staff" as UserRole;
  }
  return "customer" as UserRole;
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials, request) => {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";
        const clientIp = getClientIpFromRequest(request);
        if (!clientIp && isTrustedProxyConfigured()) {
          throw new IpRateLimitError(
            Math.ceil(IP_RATE_LIMIT_WINDOW_MS / 1000),
          );
        }

        if (!email || !password) {
          return null;
        }

        const db = await connectToDatabase();
        const nowMs = Date.now();
        if (clientIp) {
          const ipRate = await checkAndIncrementIpRateLimit(
            db,
            clientIp,
            nowMs,
          );
          if (!ipRate.allowed) {
            throw new IpRateLimitError(ipRate.remainingSeconds);
          }
        }

        const user = await db.collection("users").findOne({ email });

        if (!user || user.isActive === false) {
          return null;
        }

        const normalizedStatus =
          typeof user.status === "string"
            ? user.status.trim().toLowerCase()
            : "";
        if (
          normalizedStatus === "suspended" ||
          normalizedStatus === "inactive" ||
          normalizedStatus === "blocked"
        ) {
          return null;
        }

        const remainingLockSeconds = getRemainingSeconds(user.lockUntil, nowMs);
        if (remainingLockSeconds > 0) {
          return null;
        }

        const passwordHash =
          typeof user.passwordHash === "string" ? user.passwordHash : "";

        if (!passwordHash) {
          const failState = await recordFailedLoginAttempt(db, user._id, nowMs);
          if (failState.isLocked) {
            return null;
          }
          return null;
        }

        const isPasswordValid = await bcrypt.compare(password, passwordHash);
        if (!isPasswordValid) {
          const failState = await recordFailedLoginAttempt(db, user._id, nowMs);
          if (failState.isLocked) {
            return null;
          }
          return null;
        }

        const cleared = await clearLoginLockoutIfUnlocked(db, user._id, nowMs);
        if (!cleared.ok) {
          return null;
        }

        const role = normalizeRole(user.role);

        return {
          id: user._id.toString(),
          name: user.name ?? "",
          email: user.email,
          role,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        if (user.email) {
          token.email = String(user.email).trim().toLowerCase();
        }
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? "");
        session.user.role = (token.role as UserRole) ?? ("customer" as UserRole);
        if (token.email) {
          session.user.email = String(token.email).trim().toLowerCase();
        }
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.AUTH_SECRET,
});