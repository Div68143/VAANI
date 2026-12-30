declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    VAANI_ADMIN?: string;
    BUCKET?: R2Bucket;
  }
}
