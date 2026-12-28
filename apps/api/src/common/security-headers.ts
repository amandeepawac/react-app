import type { NestExpressApplication } from "@nestjs/platform-express";
import { randomBytes } from "node:crypto";
import helmet from "helmet";

export function applySecurityHeaders(app: NestExpressApplication): void {
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    const docsPath = "/api/v1/docs";
    if (req.path === docsPath || req.path.startsWith(`${docsPath}/`)) {
      const nonce = randomBytes(16).toString("base64");
      res.locals.swaggerCspNonce = nonce;
      res.send = new Proxy(res.send, {
        apply(target, thisArg, args) {
          const [body] = args;
          if (typeof body === "string" && /<html\b/i.test(body)) {
            args[0] = body.replace(/<script(?![^>]*\bnonce=)(?=[\s>])/gi, `<script nonce="${nonce}"`);
          }
          return Reflect.apply(target, thisArg, args);
        },
      });
    }
    next();
  });
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          frameAncestors: ["'none'"],
          fontSrc: ["'self'", "data:"],
          scriptSrc: [
            "'self'",
            (_req, res) => {
              const nonce: unknown = res.locals.swaggerCspNonce;
              return typeof nonce === "string" ? `'nonce-${nonce}'` : "'self'";
            },
          ],
          // Swagger UI ships inline style blocks and style attributes. Keep
          // inline styles scoped here instead of allowing remote style hosts.
          styleSrc: ["'self'", "'unsafe-inline'"],
          workerSrc: ["'none'"],
        },
      },
    }),
  );
}
