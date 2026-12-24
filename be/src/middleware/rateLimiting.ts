import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import type { Request, Response } from "express";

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
    return req.user?.id ?? ipKeyGenerator(req.ip!);
  },
});
