import crypto from "crypto";

export interface GcpBucketConfig {
  projectId: string;
  bucketName: string;
  clientEmail: string;
  privateKey: string;
  cdnBaseUrl?: string;
}

export interface GcpUploadResult {
  provider: "gcp";
  bucket: string;
  objectKey: string;
  publicUrl: string;
  loaderUrl: string;
  bytes: number;
  simulated?: boolean;
}

function getGcpConfig(): GcpBucketConfig {
  return {
    projectId: process.env.GCP_PROJECT_ID || "",
    bucketName: process.env.GCP_BUCKET_NAME || "civictax-municipal-assets",
    clientEmail: process.env.GCP_CLIENT_EMAIL || "",
    privateKey: (process.env.GCP_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
    cdnBaseUrl: process.env.GCP_CDN_BASE_URL || "",
  };
}

/**
 * GCP Cloud Storage Bucket Utility (for Asset Loading, V4 Signed URLs & Uploads)
 */
export class GcpBucketUtility {
  private config: GcpBucketConfig;

  constructor(customConfig?: Partial<GcpBucketConfig>) {
    this.config = { ...getGcpConfig(), ...customConfig };
  }

  isConfigured(): boolean {
    return Boolean(
      this.config.projectId &&
        this.config.bucketName &&
        this.config.clientEmail &&
        this.config.privateKey
    );
  }

  /**
   * Returns the public or Cloud CDN loader URL for a stored GCP object key.
   */
  getLoaderUrl(objectKey: string): string {
    const cleanKey = objectKey.replace(/^\/+/, "");
    if (this.config.cdnBaseUrl) {
      return `${this.config.cdnBaseUrl.replace(/\/+$/, "")}/${cleanKey}`;
    }
    return `https://storage.googleapis.com/${this.config.bucketName}/${cleanKey}`;
  }

  /**
   * Generates a V4 Signed URL for secure time-limited object loading/downloading from GCP Cloud Storage.
   */
  createV4SignedReadUrl(objectKey: string, expiresInSeconds = 900): string {
    const cleanKey = objectKey.replace(/^\/+/, "");
    if (!this.isConfigured()) {
      return this.getLoaderUrl(cleanKey);
    }

    const now = new Date();
    const datestamp = now.toISOString().slice(0, 10).replace(/-/g, "");
    const timestamp = now
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

    const credentialScope = `${datestamp}/auto/storage/goog4_request`;
    const host = "storage.googleapis.com";
    const canonicalUri = `/${this.config.bucketName}/${encodeURI(cleanKey)}`;

    const params = new URLSearchParams({
      "X-Goog-Algorithm": "GOOG4-RSA-SHA256",
      "X-Goog-Credential": `${this.config.clientEmail}/${credentialScope}`,
      "X-Goog-Date": timestamp,
      "X-Goog-Expires": String(expiresInSeconds),
      "X-Goog-SignedHeaders": "host",
    });

    const canonicalQuery = params.toString();
    const canonicalRequest = [
      "GET",
      canonicalUri,
      canonicalQuery,
      `host:${host}\n`,
      "host",
      "UNSIGNED-PAYLOAD",
    ].join("\n");

    const hash = crypto
      .createHash("sha256")
      .update(canonicalRequest)
      .digest("hex");

    const stringToSign = [
      "GOOG4-RSA-SHA256",
      timestamp,
      credentialScope,
      hash,
    ].join("\n");

    const signer = crypto.createSign("RSA-SHA256");
    signer.update(stringToSign);
    const signature = signer.sign(this.config.privateKey, "hex");

    return `https://${host}${canonicalUri}?${canonicalQuery}&X-Goog-Signature=${signature}`;
  }

  /**
   * Mints an OAuth2 access token using Service Account JWT assertion and uploads to GCP JSON API.
   */
  private async getAccessToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(
      JSON.stringify({ alg: "RS256", typ: "JWT" })
    ).toString("base64url");
    const claim = Buffer.from(
      JSON.stringify({
        iss: this.config.clientEmail,
        scope: "https://www.googleapis.com/auth/devstorage.read_write",
        aud: "https://oauth2.googleapis.com/token",
        exp: now + 3600,
        iat: now,
      })
    ).toString("base64url");

    const unsigned = `${header}.${claim}`;
    const signer = crypto.createSign("RSA-SHA256");
    signer.update(unsigned);
    const signature = signer.sign(this.config.privateKey, "base64url");
    const assertion = `${unsigned}.${signature}`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
    });

    if (!tokenRes.ok) {
      throw new Error(`GCP OAuth token failed: ${await tokenRes.text()}`);
    }
    const tokenJson = await tokenRes.json();
    return tokenJson.access_token;
  }

  async uploadBuffer(
    fileBuffer: Buffer,
    objectKey: string,
    mimeType: string
  ): Promise<GcpUploadResult> {
    const cleanKey = objectKey.replace(/^\/+/, "");

    if (!this.isConfigured()) {
      return {
        provider: "gcp",
        bucket: this.config.bucketName,
        objectKey: cleanKey,
        publicUrl: this.getLoaderUrl(cleanKey),
        loaderUrl: this.getLoaderUrl(cleanKey),
        bytes: fileBuffer.byteLength,
        simulated: true,
      };
    }

    const accessToken = await this.getAccessToken();
    const uploadUrl = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(
      this.config.bucketName
    )}/o?uploadType=media&name=${encodeURIComponent(cleanKey)}`;

    const res = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": mimeType,
      },
      body: new Uint8Array(fileBuffer),
    });

    if (!res.ok) {
      throw new Error(`GCP Bucket upload failed: ${await res.text()}`);
    }

    return {
      provider: "gcp",
      bucket: this.config.bucketName,
      objectKey: cleanKey,
      publicUrl: this.getLoaderUrl(cleanKey),
      loaderUrl: this.createV4SignedReadUrl(cleanKey),
      bytes: fileBuffer.byteLength,
    };
  }
}

export const gcpBucket = new GcpBucketUtility();
