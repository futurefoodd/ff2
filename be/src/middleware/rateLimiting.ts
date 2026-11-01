import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import type { Request, Response } from "express";

export type AccessTokenClaims = {
  sub: string;
  EMAIL?: string;
  ROLES: string;
  authorities: string[];
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AccessTokenClaims;
      requestId: string;
    }
  }
}

const baseOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res
      .status(429)
      .json({
        message: "Too many requests, please try again later.",
        requestId: req.requestId,
      });
  },
};

export const apiLimiter = rateLimit({
  ...baseOptions,
  windowMs: 60 * 1000,
  limit: 300,
  keyGenerator: (req) => {
    if (req.user?.sub) {
      return req.user?.sub ?? req.ip!;
    }
    return ipKeyGenerator(req.ip!);
  },
});
