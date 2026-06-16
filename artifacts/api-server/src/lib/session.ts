import session from "express-session";

declare module "express-session" {
  interface SessionData {
    userId: number;
    userRole: "user" | "admin";
    userStatus: "pending" | "approved" | "rejected";
  }
}

export function createSessionMiddleware() {
  return session({
    secret: process.env.SESSION_SECRET ?? "ethiobank-lost-found-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    },
  });
}

export function requireAuth(req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) {
  if (!req.session.userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  next();
}

export function requireAdmin(req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) {
  if (!req.session.userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  if (req.session.userRole !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
}

export function requireApproved(req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) {
  if (!req.session.userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  if (req.session.userStatus !== "approved" && req.session.userRole !== "admin") {
    res.status(403).json({ error: "Your account is pending admin approval" });
    return;
  }
  next();
}
