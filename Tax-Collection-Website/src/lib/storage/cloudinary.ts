import crypto from "crypto";

export interface CloudinaryUploadResult {
  provider: "cloudinary";
  publicId: string;
  url: string;
  secureUrl: string;
  format: string;
  bytes: number;
  simulated?: boolean;
}

function getCloudinaryConfig() {
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
    folder: process.env.CLOUDINARY_UPLOAD_FOLDER || "civictax-municipal",
  };
}

/**
 * Generates an optimized Cloudinary delivery URL for any stored publicId.
 */
export function getCloudinaryLoaderUrl(
  publicId: string,
  options?: { width?: number; quality?: string | number; format?: string }
): string {
  const { cloudName } = getCloudinaryConfig();
  if (!cloudName) {
    return `/api/upload?preview=${encodeURIComponent(publicId)}`;
  }

  const transforms: string[] = [];
  if (options?.width) transforms.push(`w_${options.width}`);
  transforms.push(`q_${options?.quality ?? "auto"}`);
  transforms.push(`f_${options?.format ?? "auto"}`);

  return `https://res.cloudinary.com/${cloudName}/image/upload/${transforms.join(
    ","
  )}/${publicId}`;
}

/**
 * Uploads a file buffer or base64 data URI to Cloudinary using signed REST upload.
 * Falls back gracefully to a local simulated descriptor if Cloudinary credentials are not set.
 */
export async function uploadToCloudinary(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<CloudinaryUploadResult> {
  const { cloudName, apiKey, apiSecret, folder } = getCloudinaryConfig();

  if (!cloudName || !apiKey || !apiSecret) {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const publicId = `${folder}/${Date.now()}-${safeName}`;
    return {
      provider: "cloudinary",
      publicId,
      url: `https://res.cloudinary.com/demo/image/upload/${publicId}`,
      secureUrl: `https://res.cloudinary.com/demo/image/upload/${publicId}`,
      format: fileName.split(".").pop() || "bin",
      bytes: fileBuffer.byteLength,
      simulated: true,
    };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(signaturePayload)
    .digest("hex");

  const dataUri = `data:${mimeType};base64,${fileBuffer.toString("base64")}`;
  const form = new FormData();
  form.append("file", dataUri);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
    {
      method: "POST",
      body: form,
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Cloudinary upload failed: ${errText}`);
  }

  const json = await res.json();
  return {
    provider: "cloudinary",
    publicId: json.public_id,
    url: json.url,
    secureUrl: json.secure_url,
    format: json.format || "raw",
    bytes: json.bytes || fileBuffer.byteLength,
  };
}
